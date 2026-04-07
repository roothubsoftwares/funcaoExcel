"""
main.py

Ponto de entrada do microserviço Python.
Inicia o servidor Uvicorn / FastAPI e expõe o endpoint HTTP isolado
para o módulo de Importação & Exportação consumir arquivos Excel/CSV pesadamente.

O JSON retornado possui formato restrito utilizado posteriormente no loop de AI.
"""

from fastapi import FastAPI, File, UploadFile, Form, HTTPException
from fastapi.responses import JSONResponse, StreamingResponse
from fastapi.middleware.cors import CORSMiddleware
from encoding import detect_file_encoding
from parser import parse_dataframe, FileValidationError
from template_generator import generate_import_template
from error_handler import ErrorCatalog, handle_file_validation_error, wrap_with_error_suggestions
import logging
import json
import uuid
from fastapi import Response

logger = logging.getLogger(__name__)

app = FastAPI(title="Excel & CSV Processing Engine", version="1.1.0")

# Permitindo chamadas de localhost Next.js (em produção devia ser restrito)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/import-template")
async def get_import_template():
    """
    ✅ IMPLEMENTADO - Retorna arquivo Excel padrão para download
    
    Arquivo contém:
    - Aba "Contatos" com headers e exemplos
    - Aba "Empresas" com headers e exemplos  
    - Aba "Instruções" com guia de uso
    """
    # try:
    #     template_bytes = generate_import_template()
    #     return StreamingResponse(
    #         iter([template_bytes.getvalue()]),
    #         media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    #         headers={
    #             "Content-Disposition": "attachment; filename=modelo_importacao.xlsx"
    #         }
    #     )
    # except Exception as e:
    #     logger.error(f"[TEMPLATE] Erro ao gerar template: {e}")
    #     return JSONResponse(
    #         status_code=500,
    #         content={"error": True, "message": "Erro ao gerar modelo de importação"}
    #     )

    try:
        template_bytes_io = generate_import_template()
        # Pegamos o conteúdo bruto do BytesIO
        content = template_bytes_io.getvalue()
        
        return Response(
            content=content,
            media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            headers={
                "Content-Disposition": "attachment; filename=modelo_importacao.xlsx",
                "Access-Control-Expose-Headers": "Content-Disposition" # Importante para o navegador ler o nome
            }
        )
    except Exception as e:
        logger.error(f"[TEMPLATE] Erro ao gerar template: {e}")
        return JSONResponse(
            status_code=500,
            content={"error": True, "message": "Erro ao gerar modelo de importação"}
        )

@app.post("/parse-excel")
async def parse_excel_endpoint(file: UploadFile = File(...), memory: str = Form(None)):
    """
    Recebe um arquivo upload, detecta encoding, processa via Pandas.
    Retorna JSON com headers + preview + sugestões amigáveis.
    """
    error_id = str(uuid.uuid4())[:8]
    
    if not file.filename:
        err = ErrorCatalog.empty_file()
        return JSONResponse(status_code=err.http_status, content=err.to_dict())
    
    logger.info(f"[IMPORT ENGINE] file_received: {file.filename} (error_id={error_id})")
    
    try:
        # Validação: arquivo não vazio
        sample = await file.read(1024)
        if not sample:
            err = ErrorCatalog.empty_file()
            return JSONResponse(status_code=err.http_status, content=err.to_dict())
        
        await file.seek(0)
        content = await file.read()
        
        # 🆕 Detecção de Encoding com Logging
        calculated_encoding = detect_file_encoding(content)
        logger.info(f"[IMPORT ENGINE] encoding_detected: {calculated_encoding}")
        
        # Parse de memória (configs anteriores)
        mem_dict = {}
        if memory:
            try:
                mem_dict = json.loads(memory)
                logger.info("[IMPORT ENGINE] memory_received from frontend")
            except:
                logger.warning("[IMPORT ENGINE] Failed to parse memory JSON")
        
        # Parse principal
        result_dict = parse_dataframe(
            file_content=content,
            filename=file.filename,
            encoding=calculated_encoding,
            memory_dict=mem_dict
        )
        
        # ✅ Retorno com sucesso
        return {
            "fileName": file.filename,
            "encoding": calculated_encoding,
            "headers": result_dict["headers"],
            "previewRows": result_dict["previewRows"],
            "totalRows": result_dict["totalRows"],
            "columnTypes": result_dict.get("columnTypes", {}),
            "warnings": result_dict.get("warnings", []),
            "detectedEntities": result_dict.get("detectedEntities", {}),
            "suggestedMapping": result_dict.get("suggestedMapping", {}),
            "stats": result_dict.get("stats", {})
        }
        
    except FileValidationError as fve:
        # 🆕 Erro amigável com sugestões
        logger.warning(f"FileValidation falhou: {fve.message} (error_id={error_id})")
        err = handle_file_validation_error(fve.message, fve.details)
        return JSONResponse(status_code=err.http_status, content=err.to_dict())
    
    except ValueError as ve:
        logger.error(f"ValueError: {str(ve)} (error_id={error_id})")
        err = ErrorCatalog.parsing_error(str(ve))
        return JSONResponse(status_code=err.http_status, content=err.to_dict())
    
    except Exception as e:
        logger.error(f"Erro Crítico: {str(e)} (error_id={error_id})")
        import traceback
        logger.error(traceback.format_exc())
        err = ErrorCatalog.server_error(error_id)
        return JSONResponse(status_code=err.http_status, content=err.to_dict())

# Execução trivial de desenvolvimento (pode ser invocada via `uvicorn main:app --reload`)
if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)

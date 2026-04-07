"""
encoding.py

Responsável por detectar o encoding (conjunto de caracteres) de um arquivo de bytes.
Garante que arquivos CSV com caracteres acentuados (ã, ç, é) originados de sistemas
legados ou Windows sejam interpretados corretamente.

Estratégia de Detecção (Sequential Strict):
1º tentativa: UTF-8 (padrão web moderno)
2º tentativa: CP1252 (Windows-1252 - padrão Excel/Windows Brasil) ⭐ PRIORIDADE
3º tentativa: ISO-8859-1 (Latin-1)
4º tentativa: chardet.detect() como fallback final
"""

import chardet
import logging

logger = logging.getLogger(__name__)

def detect_file_encoding(file_content: bytes) -> str:
    """
    ✅ REFATORADO - Detecção sequencial "strict" com priorização de padrões brasileiros
    
    Retorna sempre uma string de encoding válida.
    Nunca retorna None.
    """
    if not file_content or len(file_content) == 0:
        logger.info("[ENCODING] Arquivo vazio detectado, retornando UTF-8 por padrão")
        return 'utf-8'

    # 1º tentativa: UTF-8 (padrão web moderno)
    try:
        file_content.decode('utf-8', errors='strict')
        logger.info("[ENCODING] ✅ UTF-8 válido detectado (1ª tentativa)")
        return 'utf-8'
    except UnicodeDecodeError:
        logger.debug("[ENCODING] UTF-8 falhou, tentando próximo encoding...")
        pass

    # 2º tentativa: CP1252 (Windows-1252) - ⭐ PRIORIDADE: Padrão Excel/Windows Brasil
    try:
        file_content.decode('cp1252', errors='strict')
        logger.info("[ENCODING] ✅ CP1252 (Windows-1252) detectado (2ª tentativa) - Padrão Excel Brasil")
        return 'cp1252'
    except UnicodeDecodeError:
        logger.debug("[ENCODING] CP1252 falhou, tentando próximo encoding...")
        pass

    # 3º tentativa: ISO-8859-1 (Latin-1)
    try:
        file_content.decode('iso-8859-1', errors='strict')
        logger.info("[ENCODING] ✅ ISO-8859-1 (Latin-1) detectado (3ª tentativa)")
        return 'iso-8859-1'
    except UnicodeDecodeError:
        logger.debug("[ENCODING] ISO-8859-1 falhou, tentando chardet como fallback...")
        pass

    # 4º tentativa: chardet como último recurso
    try:
        detection_result = chardet.detect(file_content)
        detected_enc = detection_result.get('encoding')
        confidence = detection_result.get('confidence', 0)
        
        if detected_enc:
            logger.info(f"[ENCODING] ⚠️ Chardet detectou: {detected_enc} (confiança: {confidence:.1%}) - 4ª tentativa")
            # Valida se chardet conseguiu decodificar
            try:
                file_content.decode(detected_enc, errors='strict')
                return detected_enc
            except (UnicodeDecodeError, LookupError):
                logger.warning(f"[ENCODING] Chardet retornou encoding inválido: {detected_enc}")
                pass
    except Exception as e:
        logger.warning(f"[ENCODING] Erro ao chamar chardet: {e}")
        pass

    # Fallback final: retorna UTF-8 como safety net
    logger.warning("[ENCODING] ⚠️ Nenhum método funcionou! Retornando UTF-8 como fallback final")
    return 'utf-8'


def validate_encoding_integrity(file_content: bytes, encoding: str) -> bool:
    """
    Valida se o arquivo decodificado com o encoding não contém
    caracteres suspeitos que indicam corrupção.
    
    Retorna True se válido, False se há potencial corrupção.
    """
    try:
        decoded = file_content.decode(encoding, errors='strict')
        
        # Conta caracteres suspeitos (indicam corrupção)
        suspicious_count = decoded.count('\ufffd')  # Unicode replacement character
        
        if suspicious_count > len(decoded) * 0.05:  # Mais de 5% suspeito?
            logger.warning(f"[ENCODING] ⚠️ File contains {suspicious_count} suspicious characters")
            return False
        
        logger.info(f"[ENCODING] ✅ Integrity check passed ({suspicious_count} suspicious chars)")
        return True
        
    except Exception as e:
        logger.error(f"[ENCODING] ❌ Integrity check failed: {e}")
        return False

import sys
import os
sys.path.append(os.getcwd())

from parser import parse_dataframe, FileValidationError
import pandas as pd

def test_parser():
    content = b"name,email,phone\nJohn Doe,john@example.com,123456789\nJane Smith,jane@example.com,987654321"
    try:
        result = parse_dataframe(content, "test.csv", "utf-8")
        print("Test passed!")
        print(f"Headers: {result['headers']}")
        print(f"Total Rows: {result['totalRows']}")
    except Exception as e:
        import traceback
        print("Test failed!")
        traceback.print_exc()
        if hasattr(e, 'details'):
            print(f"Details: {e.details}")

if __name__ == "__main__":
    test_parser()

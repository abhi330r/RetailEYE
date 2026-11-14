import uvicorn
import sys
import os

if __name__ == "__main__":
    # Ensure app module can be found
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
    print("Starting RetailEye FastAPI Edge Server on http://127.0.0.1:8080...")
    uvicorn.run("app.main:app", host="127.0.0.1", port=8080, reload=False, access_log=False)

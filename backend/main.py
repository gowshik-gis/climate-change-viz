from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from data_processor import get_map_geojson, get_timeseries
import os

app = FastAPI(title="Climate Change Impact API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/api/map/{scenario}/{year}")
async def api_map_data(scenario: str, year: int):
    try:
        return get_map_geojson(scenario, year)
    except Exception as e:
        print(f"Error in api_map_data: {e}")
        raise HTTPException(status_code=400, detail=str(e))

@app.get("/api/timeseries")
async def api_timeseries(
    lat: float = Query(..., description="Latitude"),
    lon: float = Query(..., description="Longitude")
):
    try:
        print(f"Received request: lat={lat}, lon={lon}")
        result = get_timeseries(lat, lon)
        print(f"Returning result with {len(result['scenarios'])} scenarios")
        return result
    except Exception as e:
        print(f"Error in api_timeseries: {e}")
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=400, detail=str(e))

@app.get("/api/scenarios")
async def api_scenarios():
    return {
        "scenarios": [
            {"id": "rcp26", "label": "RCP 2.6 (Mitigation)", "color": "#2ca02c"},
            {"id": "rcp45", "label": "RCP 4.5 (Moderate)", "color": "#ff7f0e"},
            {"id": "rcp85", "label": "RCP 8.5 (Business as Usual)", "color": "#d62728"}
        ],
        "year_range": [2020, 2100]
    }

# Serve frontend static files
frontend_path = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "frontend")
frontend_path = os.path.abspath(frontend_path)

if os.path.exists(frontend_path):
    app.mount("/", StaticFiles(directory=frontend_path, html=True), name="frontend")
else:
    print(f"Warning: Frontend directory not found at {frontend_path}")

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="localhost", port=8000)
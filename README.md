# Climate Change Impact Visualization & Scenario Modeling

An interactive web application visualizing global temperature anomalies under different IPCC emission scenarios (RCP 2.6, 4.5, 8.5).

## Features
- Interactive MapLibre GL JS choropleth map showing global temperature shifts.
- D3.js time-series charts comparing mitigation vs. high-emission scenarios.
- Backend processing of NetCDF climate data using Python (xarray, GeoPandas).
- FastAPI backend serving geospatial JSON data.

## Tech Stack
- **Frontend:** HTML5, CSS3, JavaScript, MapLibre GL JS, D3.js
- **Backend:** Python, FastAPI, Uvicorn
- **Data Processing:** xarray, GeoPandas, Shapely, NumPy

## How to Run
1. `cd backend`
2. `pip install -r requirements.txt`
3. `python generate_data.py` (Generate synthetic CMIP6-style NetCDF data)
4. `python main.py`
5. Open `http://localhost:8000` in your browser.
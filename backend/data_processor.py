import xarray as xr
from shapely.geometry import Polygon
import pandas as pd
import numpy as np
import json
import os

DATA_PATH = "data/synthetic_climate_data.nc"

def load_dataset():
    if not os.path.exists(DATA_PATH):
        raise FileNotFoundError(f"Data not found at {DATA_PATH}. Run generate_data.py first.")
    return xr.open_dataset(DATA_PATH)

def get_map_geojson(scenario: str, year: int):
    """
    Processes NetCDF data for a specific scenario and year into a GeoJSON FeatureCollection.
    """
    ds = load_dataset()
    var_name = f"tas_{scenario}"
    
    if var_name not in ds.data_vars:
        raise ValueError(f"Scenario {scenario} not found.")
        
    # Select the specific year
    time_sel = ds.sel(time=str(year), method="nearest")
    data_2d = time_sel[var_name].values
    
    lats = ds.lat.values
    lons = ds.lon.values
    
    features = []
    lat_step = lats[1] - lats[0] if len(lats) > 1 else 5
    lon_step = lons[1] - lons[0] if len(lons) > 1 else 5
    
    for i, lat in enumerate(lats):
        for j, lon in enumerate(lons):
            val = float(data_2d[i, j])
            if np.isnan(val):
                continue
                
            half_lat = lat_step / 2
            half_lon = lon_step / 2
            
            poly = Polygon([
                (lon - half_lon, lat - half_lat),
                (lon + half_lon, lat - half_lat),
                (lon + half_lon, lat + half_lat),
                (lon - half_lon, lat + half_lat),
                (lon - half_lon, lat - half_lat)
            ])
            
            features.append({
                "type": "Feature",
                "geometry": json.loads(json.dumps(poly.__geo_interface__)),
                "properties": {
                    "value": round(val, 2),
                    "lat": float(lat),
                    "lon": float(lon)
                }
            })
            
    return {"type": "FeatureCollection", "features": features}

def get_timeseries(lat: float, lon: float):
    """
    Extracts time series data for all scenarios at a specific lat/lon point.
    """
    ds = load_dataset()
    
    print(f"Querying timeseries for lat={lat}, lon={lon}")
    print(f"Dataset lat range: {ds.lat.min().values} to {ds.lat.max().values}")
    print(f"Dataset lon range: {ds.lon.min().values} to {ds.lon.max().values}")
    
    # Find closest grid point
    try:
        point_ds = ds.sel(lat=lat, lon=lon, method="nearest")
        
        print(f"Selected point: lat={point_ds.lat.values}, lon={point_ds.lon.values}")
        
        results = {}
        for scenario in ["rcp26", "rcp45", "rcp85"]:
            var_name = f"tas_{scenario}"
            if var_name not in point_ds.data_vars:
                print(f"Warning: {var_name} not found in dataset")
                continue
                
            times = point_ds.time.values
            values = point_ds[var_name].values
            
            # Convert numpy datetime64 to year properly
            scenario_data = []
            for t, v in zip(times, values):
                if not np.isnan(v):
                    # Convert numpy datetime64 to pandas Timestamp, then extract year
                    year = pd.Timestamp(t).year
                    scenario_data.append({
                        "year": year,
                        "value": round(float(v), 2)
                    })
            
            results[scenario] = scenario_data
            
        return {
            "location": {"lat": float(point_ds.lat.values), "lon": float(point_ds.lon.values)},
            "scenarios": results
        }
    except Exception as e:
        print(f"Error in get_timeseries: {e}")
        raise
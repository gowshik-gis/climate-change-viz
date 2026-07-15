import xarray as xr
import numpy as np
import os

def generate_synthetic_climate_data():
    """Generates synthetic CMIP6-style NetCDF data for Temperature Anomalies"""
    print("Generating synthetic climate data...")

    # Grid setup (Global, 5-degree resolution for performance)
    lats = np.arange(-87.5, 90, 5)
    lons = np.arange(-177.5, 180, 5)
    times = xr.cftime_range(start="2020", end="2100", freq="YS") # Yearly

    # Scenarios: RCP 2.6, 4.5, 8.5
    scenarios = ["rcp26", "rcp45", "rcp85"]

    data_vars = {}
    for scenario in scenarios:
        # Create realistic warming trends
        years = np.arange(len(times))
        if scenario == "rcp26":
            trend = 1.5 * (1 - np.exp(-years / 30)) # Peaks around 1.5C
        elif scenario == "rcp45":
            trend = 2.5 * (1 - np.exp(-years / 50)) # Peaks around 2.5C
        else: # rcp85
            trend = 0.04 * years + 0.0002 * years**2 # Exponential growth to ~4.5C+

        # Add spatial variance (poles warm faster - Arctic amplification)
        lat_factor = 1 + 1.5 * np.abs(lats) / 90.0

        # Add temporal noise
        noise = np.random.normal(0, 0.2, (len(times), len(lats), len(lons)))

        # Combine: (time, lat, lon)
        scenario_data = trend[:, None, None] * lat_factor[None, :, None] + noise
        data_vars[f"tas_{scenario}"] = (("time", "lat", "lon"), scenario_data)

    ds = xr.Dataset(
        data_vars,
        coords={"time": times, "lat": lats, "lon": lons},
        attrs={"title": "Synthetic CMIP6 Temperature Anomalies", "units": "Celsius"}
    )

    os.makedirs("data", exist_ok=True)
    ds.to_netcdf("data/synthetic_climate_data.nc")
    print("Data saved to data/synthetic_climate_data.nc")

if __name__ == "__main__":
    generate_synthetic_climate_data()
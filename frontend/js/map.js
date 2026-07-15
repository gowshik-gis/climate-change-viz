const ClimateMap = (() => {
    let map;
    let currentScenario = 'rcp45';
    let currentYear = 2050;
    let isPlaying = false;
    let playInterval;

    const scenarioColors = {
        rcp26: '#2ca02c',
        rcp45: '#ff7f0e',
        rcp85: '#d62728'
    };

    function init() {
        map = new maplibregl.Map({
            container: 'map',
            style: {
                version: 8,
                sources: {
                    'carto-dark': {
                        type: 'raster',
                        tiles: [
                            'https://a.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}@2x.png',
                            'https://b.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}@2x.png'
                        ],
                        tileSize: 256,
                        attribution: '&copy; CartoDB'
                    }
                },
                layers: [{
                    id: 'carto-dark-layer',
                    type: 'raster',
                    source: 'carto-dark',
                    minzoom: 0,
                    maxzoom: 20
                }]
            },
            center: [0, 20],
            zoom: 1.5
        });

        map.on('load', () => {
            console.log('Map loaded, adding climate layer...');
            
            // Add empty GeoJSON source
            map.addSource('climate-data', {
                type: 'geojson',
                data: { type: 'FeatureCollection', features: [] }
            });

            // Add fill layer for choropleth
            map.addLayer({
                'id': 'climate-fill',
                'type': 'fill',
                'source': 'climate-data',
                'paint': {
                    'fill-color': [
                        'interpolate', ['linear'], ['get', 'value'],
                        0, '#2ca02c',
                        2, '#ff7f0e',
                        4, '#d62728',
                        6, '#a50f15',
                        8, '#800026'
                    ],
                    'fill-opacity': 0.75
                }
            });

            // Add border layer
            map.addLayer({
                'id': 'climate-border',
                'type': 'line',
                'source': 'climate-data',
                'paint': {
                    'line-color': '#111',
                    'line-width': 0.5,
                    'line-opacity': 0.5
                }
            });

            console.log('Climate layer added. Loading initial data...');
            
            // Click event for time series
            map.on('click', 'climate-fill', async (e) => {
                if (e.features.length > 0) {
                    const props = e.features[0].properties;
                    console.log('Clicked location:', props.lat, props.lon);
                    
                    try {
                        await ClimateApp.fetchAndRenderTimeseries(props.lat, props.lon);
                        
                        // Remove existing markers
                        document.querySelectorAll('.maplibregl-marker').forEach(m => m.remove());
                        
                        // Add marker
                        new maplibregl.Marker({ color: '#4da6ff' })
                            .setLngLat([props.lon, props.lat])
                            .addTo(map);
                    } catch (error) {
                        console.error('Error fetching timeseries:', error);
                    }
                }
            });

            // Change cursor on hover
            map.on('mouseenter', 'climate-fill', () => map.getCanvas().style.cursor = 'pointer');
            map.on('mouseleave', 'climate-fill', () => map.getCanvas().style.cursor = '');

            // Initial data load
            updateData();
        });
    }

    async function updateData() {
        try {
            console.log(`Fetching data for ${currentScenario} year ${currentYear}...`);
            const response = await fetch(`/api/map/${currentScenario}/${currentYear}`);
            if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
            const geojson = await response.json();
            
            console.log('Received data:', geojson.features.length, 'features');
            
            if (geojson.features.length === 0) {
                console.warn('No features in data!');
                return;
            }

            if (map.getSource('climate-data')) {
                map.getSource('climate-data').setData(geojson);
                console.log('Data updated on map');
            }
        } catch (error) {
            console.error('Map update error:', error);
        }
    }

    function setScenario(scenario) {
        currentScenario = scenario;
        updateData();
    }

    function setYear(year) {
        currentYear = parseInt(year);
        document.getElementById('year-display').textContent = currentYear;
        updateData();
    }

    function togglePlay() {
        isPlaying = !isPlaying;
        const btn = document.getElementById('play-btn');
        
        if (isPlaying) {
            btn.textContent = '⏸ Pause';
            playInterval = setInterval(() => {
                let nextYear = currentYear + 5;
                if (nextYear > 2100) nextYear = 2020;
                document.getElementById('year-slider').value = nextYear;
                setYear(nextYear);
            }, 600);
        } else {
            btn.textContent = '▶ Play Timeline';
            clearInterval(playInterval);
        }
    }

    return { init, setScenario, setYear, togglePlay };
})();
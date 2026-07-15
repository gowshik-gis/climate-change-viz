const ClimateApp = (() => {
    async function init() {
        // Initialize components
        ClimateMap.init();
        ClimateCharts.init();

        // Setup UI Event Listeners
        document.getElementById('scenario-select').addEventListener('change', (e) => {
            ClimateMap.setScenario(e.target.value);
        });

        document.getElementById('year-slider').addEventListener('input', (e) => {
            ClimateMap.setYear(e.target.value);
        });

        document.getElementById('play-btn').addEventListener('click', () => {
            ClimateMap.togglePlay();
        });

        // Handle window resize for D3 chart
        window.addEventListener('resize', debounce(() => {
            // Re-initialize chart on resize to recalculate dimensions
            document.getElementById('chart').innerHTML = '';
            ClimateCharts.init();
        }, 250));
    }

    async function fetchAndRenderTimeseries(lat, lon) {
        try {
            const response = await fetch(`/api/timeseries?lat=${lat}&lon=${lon}`);
            if (!response.ok) throw new Error('Failed to fetch timeseries');
            const data = await response.json();
            ClimateCharts.update(data);
        } catch (error) {
            console.error('Timeseries error:', error);
        }
    }

    // Simple debounce utility
    function debounce(func, wait) {
        let timeout;
        return function executedFunction(...args) {
            const later = () => {
                clearTimeout(timeout);
                func(...args);
            };
            clearTimeout(timeout);
            timeout = setTimeout(later, wait);
        };
    }

    return { init, fetchAndRenderTimeseries };
})();

// Start the application when DOM is ready
document.addEventListener('DOMContentLoaded', ClimateApp.init);
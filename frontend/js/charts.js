const ClimateCharts = (() => {
    let svg, xScale, yScale, xAxis, yAxis, tooltip;
    const margin = { top: 20, right: 80, bottom: 40, left: 50 };
    let width, height, innerWidth, innerHeight;

    const scenarioConfig = {
        rcp26: { label: 'RCP 2.6', color: '#2ca02c' },
        rcp45: { label: 'RCP 4.5', color: '#ff7f0e' },
        rcp85: { label: 'RCP 8.5', color: '#d62728' }
    };

    function init() {
        const container = document.getElementById('chart');
        width = container.clientWidth || 400;
        height = container.clientHeight || 300;

        // Clear any existing SVG
        d3.select('#chart').html('');

        svg = d3.select('#chart')
            .append('svg')
            .attr('width', width)
            .attr('height', height);

        innerWidth = width - margin.left - margin.right;
        innerHeight = height - margin.top - margin.bottom;

        xScale = d3.scaleLinear().range([0, innerWidth]);
        yScale = d3.scaleLinear().range([innerHeight, 0]);

        const g = svg.append('g')
            .attr('transform', `translate(${margin.left},${margin.top})`);

        // Create axes groups
        xAxis = g.append('g')
            .attr('class', 'axis x-axis')
            .attr('transform', `translate(0,${innerHeight})`);

        yAxis = g.append('g')
            .attr('class', 'axis y-axis');

        // Add grid lines
        g.append('g')
            .attr('class', 'grid')
            .call(d3.axisLeft(yScale)
                .tickSize(-innerWidth)
                .tickFormat('')
            );

        // Axis labels
        svg.append('text')
            .attr('class', 'axis-label')
            .attr('text-anchor', 'middle')
            .attr('x', margin.left + innerWidth / 2)
            .attr('y', height - 5)
            .style('fill', '#a0a0b0')
            .style('font-size', '12px')
            .text('Year');

        svg.append('text')
            .attr('class', 'axis-label')
            .attr('text-anchor', 'middle')
            .attr('transform', 'rotate(-90)')
            .attr('x', -(margin.top + innerHeight / 2))
            .attr('y', 15)
            .style('fill', '#a0a0b0')
            .style('font-size', '12px')
            .text('Temperature Anomaly (°C)');

        // Legend
        const legend = svg.append('g')
            .attr('transform', `translate(${width - 70}, ${margin.top})`);

        Object.entries(scenarioConfig).forEach(([key, val], i) => {
            const lg = legend.append('g').attr('transform', `translate(0, ${i * 25})`);
            lg.append('rect')
                .attr('width', 15)
                .attr('height', 15)
                .attr('fill', val.color)
                .attr('rx', 3);
            lg.append('text')
                .attr('x', 20)
                .attr('y', 12)
                .text(val.label)
                .style('fill', '#e0e0e0')
                .style('font-size', '11px');
        });

        // Show placeholder text
        showPlaceholder();
    }

    function showPlaceholder() {
        const g = svg.select('g') || svg.append('g');
        
        // Remove any existing placeholder
        g.selectAll('.placeholder-text').remove();
        
        g.append('text')
            .attr('class', 'placeholder-text')
            .attr('x', innerWidth / 2)
            .attr('y', innerHeight / 2)
            .attr('text-anchor', 'middle')
            .style('fill', '#a0a0b0')
            .style('font-size', '14px')
            .text('Click on the map to view time series data');
    }

    function update(data) {
        console.log('Updating chart with data:', data);
        
        const container = document.getElementById('chart');
        width = container.clientWidth || 400;
        height = container.clientHeight || 300;
        
        innerWidth = width - margin.left - margin.right;
        innerHeight = height - margin.top - margin.bottom;

        // Remove placeholder
        svg.selectAll('.placeholder-text').remove();

        // Prepare data
        const allPoints = [];
        const seriesData = [];

        Object.entries(data.scenarios).forEach(([scenario, points]) => {
            if (points && points.length > 0) {
                seriesData.push({
                    id: scenario,
                    color: scenarioConfig[scenario].color,
                    values: points
                });
                allPoints.push(...points);
            }
        });

        if (allPoints.length === 0) {
            console.warn('No data points found');
            showPlaceholder();
            return;
        }

        // Update scales
        const years = allPoints.map(d => d.year);
        const values = allPoints.map(d => d.value);
        
        xScale.domain([d3.min(years), d3.max(years)]);
        yScale.domain([0, d3.max(values) * 1.1]);

        // Update axes
        const g = svg.select('g');
        
        // Update grid
        g.selectAll('.grid').remove();
        g.append('g')
            .attr('class', 'grid')
            .call(d3.axisLeft(yScale)
                .tickSize(-innerWidth)
                .tickFormat('')
            );

        // Update or create axes
        g.select('.x-axis')
            .call(d3.axisBottom(xScale).tickFormat(d3.format('d')));
        
        g.select('.y-axis')
            .call(d3.axisLeft(yScale).ticks(6));

        // Line generator
        const line = d3.line()
            .x(d => xScale(d.year))
            .y(d => yScale(d.value))
            .curve(d3.curveMonotoneX);

        // Bind data to paths
        const paths = g.selectAll('.line-path').data(seriesData, d => d.id);

        // Enter new paths
        paths.enter()
            .append('path')
            .attr('class', 'line-path')
            .attr('fill', 'none')
            .attr('stroke-width', 2.5)
            .merge(paths)
            .transition()
            .duration(800)
            .attr('stroke', d => d.color)
            .attr('d', d => line(d.values));

        // Remove old paths
        paths.exit().remove();

        // Add interactive overlay
        g.selectAll('.hover-overlay').remove();
        g.append('rect')
            .attr('class', 'hover-overlay')
            .attr('width', innerWidth)
            .attr('height', innerHeight)
            .attr('fill', 'none')
            .attr('pointer-events', 'all')
            .on('mousemove', function(event) {
                const [mouseX] = d3.pointer(event);
                const year = Math.round(xScale.invert(mouseX));
                
                let tooltipHtml = `<strong>Year: ${year}</strong><br/>`;
                seriesData.forEach(s => {
                    const pt = s.values.find(p => p.year === year);
                    if (pt) {
                        tooltipHtml += `<span style="color:${s.color}">●</span> ${scenarioConfig[s.id].label}: ${pt.value.toFixed(2)}°C<br/>`;
                    }
                });

                if (!tooltip) {
                    tooltip = d3.select('body').append('div')
                        .attr('class', 'tooltip')
                        .style('position', 'absolute')
                        .style('background', 'rgba(0,0,0,0.85)')
                        .style('color', 'white')
                        .style('padding', '8px')
                        .style('border-radius', '4px')
                        .style('font-size', '12px')
                        .style('pointer-events', 'none')
                        .style('opacity', 0);
                }

                tooltip.html(tooltipHtml)
                    .style('left', (event.pageX + 15) + 'px')
                    .style('top', (event.pageY - 28) + 'px')
                    .style('opacity', 1);
            })
            .on('mouseleave', function() {
                if (tooltip) {
                    tooltip.style('opacity', 0);
                }
            });

        console.log('Chart updated successfully');
    }

    return { init, update };
})();
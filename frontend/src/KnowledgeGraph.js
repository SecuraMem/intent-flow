import React, { useEffect, useRef } from 'react';
import * as d3 from 'd3';
import './KnowledgeGraph.css';

const KnowledgeGraph = ({ data, onNodeSelect, highlightedPath, selectedNode }) => {
    const svgRef = useRef();

    useEffect(() => {
        if (data && data.nodes && data.links) {
            // Validate and clean data
            const nodeIds = new Set(data.nodes.map(n => n.id));
            const validLinks = data.links.filter(link => {
                const sourceId = typeof link.source === 'object' ? link.source.id : link.source;
                const targetId = typeof link.target === 'object' ? link.target.id : link.target;
                return nodeIds.has(sourceId) && nodeIds.has(targetId);
            });

            console.log('Knowledge Graph Data:', {
                nodes: data.nodes.length,
                links: validLinks.length,
                invalidLinks: data.links.length - validLinks.length,
                avgConnections: (validLinks.length * 2) / data.nodes.length,
                nodeGroups: data.nodes.reduce((acc, node) => {
                    acc[node.group] = (acc[node.group] || 0) + 1;
                    return acc;
                }, {})
            });

            // Use validated links
            const cleanData = {
                nodes: data.nodes,
                links: validLinks
            };

            const svg = d3.select(svgRef.current);
            svg.selectAll("*").remove(); // Clear previous graph

            // Get container dimensions
            const container = svgRef.current.parentElement;
            const width = container.clientWidth;
            const height = container.clientHeight;

            svg.attr("width", width).attr("height", height);

            // Create main group for zooming
            const g = svg.append("g");

            // Color scheme matching demo
            const colorScale = {
                core: "#ff6b6b",
                subtopic: "#4ecdc4", 
                question: "#45b7d1",
                tool: "#f9ca24",
                metric: "#6c5ce7",
                content: "#a29bfe"
            };

            // Create tooltip
            const tooltip = d3.select("body").append("div")
                .attr("class", "d3-tooltip")
                .style("opacity", 0)
                .style("position", "absolute")
                .style("background", "rgba(0,0,0,0.9)")
                .style("color", "white")
                .style("padding", "10px")
                .style("border-radius", "5px")
                .style("font-size", "12px")
                .style("max-width", "200px")
                .style("pointer-events", "none")
                .style("z-index", "1000");

            // Setup zoom behavior
            const zoom = d3.zoom()
                .scaleExtent([0.1, 3])
                .on("zoom", (event) => {
                    g.attr("transform", event.transform);
                });
            
            svg.call(zoom);

            // Create force simulation optimized for dense networks
            const simulation = d3.forceSimulation(cleanData.nodes)
                .force("link", d3.forceLink(cleanData.links)
                    .id(d => d.id)
                    .distance(d => {
                        // Shorter distances for stronger connections
                        const baseDistance = 60;
                        const strengthMultiplier = (1 - (d.strength || 0.5)) * 30;
                        return baseDistance + strengthMultiplier;
                    })
                    .strength(d => (d.strength || 0.5) * 0.8) // Link strength affects pulling force
                )
                .force("charge", d3.forceManyBody()
                    .strength(d => {
                        // Less repulsion for core nodes, more for periphery
                        const baseCharge = d.group === 'core' ? -400 : -200;
                        const sizeMultiplier = (d.size || 10) * 3;
                        return baseCharge - sizeMultiplier;
                    })
                )
                .force("center", d3.forceCenter(width / 2, height / 2).strength(0.1))
                .force("collision", d3.forceCollide()
                    .radius(d => (d.size || 10) + 8)
                    .strength(0.8)
                )
                // Add position force to keep core nodes central
                .force("position", d3.forceRadial()
                    .radius(d => d.group === 'core' ? 100 : 200)
                    .x(width / 2)
                    .y(height / 2)
                    .strength(d => d.group === 'core' ? 0.1 : 0.02)
                );

            // Create links with variable thickness
            const link = g.append("g")
                .selectAll("line")
                .data(cleanData.links)
                .enter()
                .append("line")
                .attr("class", "link")
                .style("stroke", "rgba(255,255,255,0.6)")
                .style("stroke-width", d => Math.sqrt((d.strength || 0.5) * 3))
                .style("transition", "all 0.3s ease");

            // Create nodes with professional styling
            const node = g.append("g")
                .selectAll("circle")
                .data(cleanData.nodes)
                .enter()
                .append("circle")
                .attr("class", "node")
                .attr("r", d => d.size || 10)
                .style("fill", d => colorScale[d.group] || "#999")
                .style("stroke", "#fff")
                .style("stroke-width", "2px")
                .style("cursor", "pointer")
                .style("transition", "all 0.3s ease")
                .call(d3.drag()
                    .on("start", dragstarted)
                    .on("drag", dragged)
                    .on("end", dragended));

            // Create labels with smart sizing
            const label = g.append("g")
                .selectAll("text")
                .data(cleanData.nodes)
                .enter()
                .append("text")
                .attr("class", "node-label")
                .text(d => d.id.length > 20 ? d.id.substring(0, 18) + "..." : d.id)
                .style("font-size", d => Math.max(8, (d.size || 10) * 0.4) + "px")
                .style("fill", "white")
                .style("text-anchor", "middle")
                .style("pointer-events", "none")
                .style("text-shadow", "1px 1px 2px rgba(0,0,0,0.7)");

            // Add hover events with tooltips
            node.on("mouseover", function(event, d) {
                // Highlight node
                d3.select(this)
                    .style("stroke-width", "4px")
                    .style("filter", "brightness(1.3)");

                // Show tooltip
                tooltip.transition()
                    .duration(200)
                    .style("opacity", 1);
                
                tooltip.html(`<strong>${d.id}</strong><br/>${d.description || 'No description available'}`)
                    .style("left", (event.pageX + 10) + "px")
                    .style("top", (event.pageY - 10) + "px");
            })
            .on("mouseout", function(event, d) {
                // Reset node
                d3.select(this)
                    .style("stroke-width", "2px")
                    .style("filter", "brightness(1)");

                // Hide tooltip
                tooltip.transition()
                    .duration(200)
                    .style("opacity", 0);
            })
            .on("click", function(event, d) {
                if (onNodeSelect) {
                    onNodeSelect(d);
                }
            });

            // Update positions on simulation tick
            simulation.on("tick", () => {
                link
                    .attr("x1", d => d.source.x)
                    .attr("y1", d => d.source.y)
                    .attr("x2", d => d.target.x)
                    .attr("y2", d => d.target.y);

                node
                    .attr("cx", d => d.x)
                    .attr("cy", d => d.y);

                label
                    .attr("x", d => d.x)
                    .attr("y", d => d.y + 4);
            });

            // Handle path highlighting
            if (highlightedPath) {
                const relatedNodes = getRelatedNodes(highlightedPath, cleanData);
                
                node.style("opacity", d => relatedNodes.has(d.id) ? 1 : 0.3);
                label.style("opacity", d => relatedNodes.has(d.id) ? 1 : 0.3);
                link.style("opacity", d => 
                    relatedNodes.has(d.source.id) && relatedNodes.has(d.target.id) ? 1 : 0.2
                );
            } else {
                // Reset highlighting
                node.style("opacity", 1);
                label.style("opacity", 1);
                link.style("opacity", 1);
            }

            // Drag functions
            function dragstarted(event, d) {
                if (!event.active) simulation.alphaTarget(0.3).restart();
                d.fx = d.x;
                d.fy = d.y;
            }

            function dragged(event, d) {
                d.fx = event.x;
                d.fy = event.y;
            }

            function dragended(event, d) {
                if (!event.active) simulation.alphaTarget(0);
                d.fx = null;
                d.fy = null;
            }

            // Initial zoom animation
            setTimeout(() => {
                svg.transition()
                    .duration(1500)
                    .call(zoom.transform, d3.zoomIdentity.translate(50, 50).scale(0.8));
            }, 1000);

            // Cleanup function
            return () => {
                tooltip.remove();
            };
        }
    }, [data, highlightedPath, selectedNode, onNodeSelect]);

    // Helper function to get related nodes based on path type
    const getRelatedNodes = (pathType, graphData) => {
        const relatedNodes = new Set();
        
        // Find nodes containing the path keyword
        graphData.nodes.forEach(node => {
            if (node.id.toLowerCase().includes(pathType.toLowerCase()) || 
                node.group === pathType ||
                (node.description && node.description.toLowerCase().includes(pathType.toLowerCase()))) {
                relatedNodes.add(node.id);
                
                // Add connected nodes
                graphData.links.forEach(link => {
                    if (link.source.id === node.id || link.source === node.id) {
                        relatedNodes.add(typeof link.target === 'string' ? link.target : link.target.id);
                    }
                    if (link.target.id === node.id || link.target === node.id) {
                        relatedNodes.add(typeof link.source === 'string' ? link.source : link.source.id);
                    }
                });
            }
        });
        
        return relatedNodes;
    };

    return (
        <svg ref={svgRef} style={{ width: '100%', height: '100%' }}></svg>
    );
};

export default KnowledgeGraph;
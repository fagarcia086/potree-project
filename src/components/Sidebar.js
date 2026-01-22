/* global Potree */
import React, { useState, useEffect, useCallback } from 'react';
import './Sidebar.css';

// SVG Icons as components
const GearIcon = () => (
    <svg className="gear-icon" viewBox="0 0 24 24">
        <path d="M19.14,12.94c0.04-0.3,0.06-0.61,0.06-0.94c0-0.32-0.02-0.64-0.07-0.94l2.03-1.58c0.18-0.14,0.23-0.41,0.12-0.61 l-1.92-3.32c-0.12-0.22-0.37-0.29-0.59-0.22l-2.39,0.96c-0.5-0.38-1.03-0.7-1.62-0.94L14.4,2.81c-0.04-0.24-0.24-0.41-0.48-0.41 h-3.84c-0.24,0-0.43,0.17-0.47,0.41L9.25,5.35C8.66,5.59,8.12,5.92,7.63,6.29L5.24,5.33c-0.22-0.08-0.47,0-0.59,0.22L2.74,8.87 C2.62,9.08,2.66,9.34,2.86,9.48l2.03,1.58C4.84,11.36,4.8,11.69,4.8,12s0.02,0.64,0.07,0.94l-2.03,1.58 c-0.18,0.14-0.23,0.41-0.12,0.61l1.92,3.32c0.12,0.22,0.37,0.29,0.59,0.22l2.39-0.96c0.5,0.38,1.03,0.7,1.62,0.94l0.36,2.54 c0.05,0.24,0.24,0.41,0.48,0.41h3.84c0.24,0,0.44-0.17,0.47-0.41l0.36-2.54c0.59-0.24,1.13-0.56,1.62-0.94l2.39,0.96 c0.22,0.08,0.47,0,0.59-0.22l1.92-3.32c0.12-0.22,0.07-0.47-0.12-0.61L19.14,12.94z M12,15.6c-1.98,0-3.6-1.62-3.6-3.6 s1.62-3.6,3.6-3.6s3.6,1.62,3.6,3.6S13.98,15.6,12,15.6z"/>
    </svg>
);

const TreeItem = ({ label, visible, onToggle, children, icon, action, onAction }) => {
    const [expanded, setExpanded] = useState(true);

    return (
        <div className="tree-node">
            <div className="tree-item">
                {children && children.length > 0 && (
                    <div className="tree-toggle" onClick={() => setExpanded(!expanded)}>
                        {expanded ? '▼' : '▶'}
                    </div>
                )}
                {(!children || children.length === 0) && <div style={{ width: 21 }}></div>}
                
                <input 
                    type="checkbox" 
                    className="tree-checkbox"
                    checked={visible}
                    onChange={(e) => onToggle(e.target.checked)}
                />
                
                {icon && <div className="tree-icon">{icon}</div>}
                
                <div className="tree-label" title={label}>{label}</div>
                
                {action && (
                    <div className="tree-action" onClick={onAction}>
                        {action}
                    </div>
                )}
            </div>
            {children && expanded && (
                <div className="tree-children">
                    {children}
                </div>
            )}
        </div>
    );
};

const PropertiesModal = ({ pointcloud, onClose, onUpdate }) => {
    if (!pointcloud) return null;

    const material = pointcloud.material;
    
    // Draggable state
    const [position, setPosition] = useState({ x: 350, y: 100 });
    const [isDragging, setIsDragging] = useState(false);
    const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });

    // Local state for sliders to avoid jumpiness if needed, 
    // but direct mutation + forceUpdate is common in Three.js apps for performance
    // We'll use a simple forceUpdate wrapper for the modal itself to show slider values updating
    const [, setTick] = useState(0);
    const update = () => {
        setTick(t => t + 1);
        onUpdate();
    };

    const handleMouseDown = (e) => {
        setIsDragging(true);
        setDragOffset({
            x: e.clientX - position.x,
            y: e.clientY - position.y
        });
    };

    const handleMouseMove = useCallback((e) => {
        if (isDragging) {
            setPosition({
                x: e.clientX - dragOffset.x,
                y: e.clientY - dragOffset.y
            });
        }
    }, [isDragging, dragOffset]);

    const handleMouseUp = () => {
        setIsDragging(false);
    };

    useEffect(() => {
        if (isDragging) {
            window.addEventListener('mousemove', handleMouseMove);
            window.addEventListener('mouseup', handleMouseUp);
        } else {
            window.removeEventListener('mousemove', handleMouseMove);
            window.removeEventListener('mouseup', handleMouseUp);
        }
        return () => {
            window.removeEventListener('mousemove', handleMouseMove);
            window.removeEventListener('mouseup', handleMouseUp);
        };
    }, [isDragging, handleMouseMove]);

    return (
        <div className="modal-overlay">
            <div 
                className="modal-content" 
                style={{ 
                    top: position.y, 
                    left: position.x,
                    margin: 0,
                    transform: 'none' 
                }}
            >
                <div 
                    className="modal-header"
                    onMouseDown={handleMouseDown}
                >
                    <h3 className="modal-title">Properties: {pointcloud.name}</h3>
                    <button className="modal-close" onClick={onClose}>&times;</button>
                </div>
                <div className="modal-body">
                    <div className="property-group">
                        <label className="property-label">Name</label>
                        <input 
                            className="property-input"
                            value={pointcloud.name}
                            onChange={(e) => {
                                pointcloud.name = e.target.value;
                                update();
                            }}
                        />
                    </div>
                    
                    {material && (
                        <>
                            <div className="property-group">
                                <label className="property-label">Attribute</label>
                                <select 
                                    className="property-input"
                                    value={material.activeAttributeName || "color"}
                                    onChange={(e) => {
                                        material.activeAttributeName = e.target.value;
                                        update();
                                    }}
                                >
                                    <option value="color">RGB</option>
                                    <option value="elevation">Elevation</option>
                                    <option value="intensity">Intensity</option>
                                    <option value="classification">Classification</option>
                                    <option value="returnNumber">Return Number</option>
                                    <option value="sourceID">Source ID</option>
                                    <option value="normal">Normal</option>
                                    <option value="composite">Composite</option>
                                </select>
                            </div>

                            {material.activeAttributeName === "elevation" && (
                                <div className="property-group">
                                    <label className="property-label">Elevation Range</label>
                                    <div style={{ display: 'flex', gap: '5px' }}>
                                        <input 
                                            className="property-input"
                                            type="number"
                                            value={material.elevationRange[0].toFixed(2)}
                                            onChange={(e) => {
                                                const val = parseFloat(e.target.value);
                                                if (!isNaN(val)) {
                                                    material.elevationRange = [val, material.elevationRange[1]];
                                                    update();
                                                }
                                            }}
                                        />
                                        <input 
                                            className="property-input"
                                            type="number"
                                            value={material.elevationRange[1].toFixed(2)}
                                            onChange={(e) => {
                                                const val = parseFloat(e.target.value);
                                                if (!isNaN(val)) {
                                                    material.elevationRange = [material.elevationRange[0], val];
                                                    update();
                                                }
                                            }}
                                        />
                                    </div>
                                </div>
                            )}

                            <div className="property-group">
                                <label className="property-label">Point Size: {material.size.toFixed(2)}</label>
                                <input 
                                    type="range" 
                                    min="0" max="10" step="0.1" 
                                    value={material.size}
                                    onChange={(e) => {
                                        material.size = parseFloat(e.target.value);
                                        update();
                                    }}
                                    style={{ width: '100%' }}
                                />
                            </div>

                            <div className="property-group">
                                <label className="property-label">Opacity: {material.opacity.toFixed(2)}</label>
                                <input 
                                    type="range" 
                                    min="0" max="1" step="0.01" 
                                    value={material.opacity}
                                    onChange={(e) => {
                                        material.opacity = parseFloat(e.target.value);
                                        update();
                                    }}
                                    style={{ width: '100%' }}
                                />
                            </div>
                            
                            <div className="property-group">
                                <label className="property-label">Point Shape</label>
                                <select 
                                    className="property-input"
                                    value={material.shape}
                                    onChange={(e) => {
                                        material.shape = parseInt(e.target.value);
                                        update();
                                    }}
                                >
                                    <option value={0}>Square</option>
                                    <option value={1}>Circle</option>
                                    <option value={2}>Paraboloid</option>
                                </select>
                            </div>
                            
                            <div className="property-group">
                                <label className="property-label">Point Sizing</label>
                                <select 
                                    className="property-input"
                                    value={material.pointSizeType}
                                    onChange={(e) => {
                                        material.pointSizeType = parseInt(e.target.value);
                                        update();
                                    }}
                                >
                                    <option value={0}>Fixed</option>
                                    <option value={1}>Attenuated</option>
                                    <option value={2}>Adaptive</option>
                                </select>
                            </div>
                        </>
                    )}
                    
                    <div className="property-group">
                        <div className="property-row">
                            <span>Visible</span>
                            <input 
                                type="checkbox" 
                                checked={pointcloud.visible}
                                onChange={(e) => {
                                    pointcloud.visible = e.target.checked;
                                    update();
                                }}
                                style={{ width: 'auto' }}
                            />
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

const Section = ({ title, children, defaultExpanded = false }) => {
    const [expanded, setExpanded] = useState(defaultExpanded);

    return (
        <div className="section">
            <div 
                className="section-header" 
                onClick={() => setExpanded(!expanded)}
                style={{ cursor: 'pointer', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
            >
                <span>{title}</span>
                <span>{expanded ? '▼' : '▶'}</span>
            </div>
            {expanded && (
                <div className="section-content">
                    {children}
                </div>
            )}
        </div>
    );
};

const Sidebar = ({ viewer }) => {
    // Appearance State
    const [pointBudget, setPointBudget] = useState(viewer.getPointBudget());
    const [edlEnabled, setEdlEnabled] = useState(viewer.getEDLEnabled());
    const [edlRadius, setEdlRadius] = useState(viewer.getEDLRadius());
    const [edlStrength, setEdlStrength] = useState(viewer.getEDLStrength());

    // Scene State
    const [pointclouds, setPointclouds] = useState([]);
    const [measurements, setMeasurements] = useState([]);
    const [annotations, setAnnotations] = useState([]);
    const [activePointCloud, setActivePointCloud] = useState(null);
    
    // Force update helper
    const [, updateState] = useState();
    const forceUpdate = useCallback(() => updateState({}), []);

    useEffect(() => {
        // Event Listeners for Appearance
        const onPointBudgetChanged = () => setPointBudget(viewer.getPointBudget());
        const onEdlEnabledChanged = () => setEdlEnabled(viewer.getEDLEnabled());
        const onEdlRadiusChanged = () => setEdlRadius(viewer.getEDLRadius());
        const onEdlStrengthChanged = () => setEdlStrength(viewer.getEDLStrength());
        
        viewer.addEventListener('point_budget_changed', onPointBudgetChanged);
        viewer.addEventListener('use_edl_changed', onEdlEnabledChanged);
        viewer.addEventListener('edl_radius_changed', onEdlRadiusChanged);
        viewer.addEventListener('edl_strength_changed', onEdlStrengthChanged);

        // Event Listeners for Scene
        const updateScene = () => {
            setPointclouds([...viewer.scene.pointclouds]);
            setMeasurements([...viewer.scene.measurements, ...viewer.scene.profiles]);
            
            // Annotations are a bit different, need to traverse
            const anns = [];
            viewer.scene.annotations.traverseDescendants(a => {
                if (a !== viewer.scene.annotations) anns.push(a);
            });
            setAnnotations(anns);
        };

        viewer.scene.addEventListener('pointcloud_added', updateScene);
        viewer.scene.addEventListener('pointcloud_removed', updateScene);
        viewer.scene.addEventListener('measurement_added', updateScene);
        viewer.scene.addEventListener('measurement_removed', updateScene);
        viewer.scene.addEventListener('profile_added', updateScene);
        viewer.scene.addEventListener('profile_removed', updateScene);
        viewer.scene.annotations.addEventListener('annotation_added', updateScene);
        viewer.scene.annotations.addEventListener('annotation_removed', updateScene);

        // Initial update
        updateScene();

        return () => {
            viewer.removeEventListener('point_budget_changed', onPointBudgetChanged);
            viewer.removeEventListener('use_edl_changed', onEdlEnabledChanged);
            viewer.removeEventListener('edl_radius_changed', onEdlRadiusChanged);
            viewer.removeEventListener('edl_strength_changed', onEdlStrengthChanged);
            
            if (viewer.scene) {
                viewer.scene.removeEventListener('pointcloud_added', updateScene);
                viewer.scene.removeEventListener('pointcloud_removed', updateScene);
                viewer.scene.removeEventListener('measurement_added', updateScene);
                viewer.scene.removeEventListener('measurement_removed', updateScene);
                viewer.scene.removeEventListener('profile_added', updateScene);
                viewer.scene.removeEventListener('profile_removed', updateScene);
                viewer.scene.annotations.removeEventListener('annotation_added', updateScene);
                viewer.scene.annotations.removeEventListener('annotation_removed', updateScene);
            }
        };
    }, [viewer]);

    // Handlers
    const handlePointBudgetChange = (e) => {
        const val = parseInt(e.target.value);
        setPointBudget(val);
        viewer.setPointBudget(val);
    };

    const handleEdlToggle = (e) => {
        const checked = e.target.checked;
        setEdlEnabled(checked);
        viewer.setEDLEnabled(checked);
        
        // This addresses the issue where background turns green when EDL is disabled
        // In Potree 1.8+, EDL is often tied to how the background/skybox is rendered
        if (!checked) {
             // Force a background color update or scene refresh if needed
             // viewer.renderer.setClearColor(0x000000, 0); // Transparent or black
             // However, Potree usually handles this. If it turns green, it might be a specific Potree setting.
             // We'll try to ensure background is correct.
             viewer.background = "black"; // Or "gradient", "skybox"
        }
    };

    const handleEdlRadiusChange = (e) => {
        const val = parseFloat(e.target.value);
        setEdlRadius(val);
        viewer.setEDLRadius(val);
    };

    const handleEdlStrengthChange = (e) => {
        const val = parseFloat(e.target.value);
        setEdlStrength(val);
        viewer.setEDLStrength(val);
    };

    // Tool Handlers
    const startPointMeasurement = () => {
        viewer.measuringTool.startInsertion({
            showDistances: false,
            showAngles: false,
            showCoordinates: true,
            showArea: false,
            closed: true,
            maxMarkers: 1,
            name: 'Point'
        });
    };

    const startDistanceMeasurement = () => {
        viewer.measuringTool.startInsertion({
            showDistances: true,
            showArea: false,
            closed: false,
            name: 'Measure Distance'
        });
    };

    const startProfile = () => {
        viewer.profileTool.startInsertion({ name: 'Cross-Section' });
    };

    const startAnnotation = () => {
        // Need to check if annotationTool exists, might be part of viewer or need custom implementation
        // Potree 1.8 has viewer.annotationTool
        // For now, let's assume we can add a basic annotation
        // Or trigger the same logic as Potree's toolbar
        
        // This simulates the behavior of the annotation tool button in Potree
        // which starts the insertion mode for annotations
        viewer.annotationTool.startInsertion();
    };

    const saveProject = () => {
        // Basic save functionality (export to JSON)
        // Similar to Potree.saveProject(viewer)
        const data = Potree.saveProject(viewer);
        const json = JSON.stringify(data, null, 4);
        const blob = new Blob([json], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = "potree_project.json";
        a.click();
        URL.revokeObjectURL(url);
    };

    // Group point clouds by their base name to create hierarchy
    const groupedPointClouds = pointclouds.reduce((acc, pc) => {
        // Logic to group point clouds. 
        // We'll check if they share a common prefix or are related
        // For this specific request "layer 1 sub layer", we'll create a dummy hierarchy for demonstration
        // based on the loaded point clouds.
        
        // In a real app, you might parse the name or use metadata
        const name = pc.name;
        
        // Example grouping: if name contains "Lion", put it under "Lion Takanawa"
        let groupName = "Other";
        if (name.includes("Lion")) groupName = "Lion Takanawa Layers";
        else if (name.includes("Dam")) groupName = "Dam Layers";
        else if (name.includes("LiDAR")) groupName = "LiDAR Layers";
        
        if (!acc[groupName]) acc[groupName] = [];
        acc[groupName].push(pc);
        
        return acc;
    }, {});

    return (
        <div className="sidebar-container">
            <div className="sidebar-header">
                <img 
                    src={`${Potree.resourcePath}/uai_logo.png`} 
                    alt="UAI Logo" 
                    className="sidebar-logo"
                    onError={(e) => { e.target.style.display = 'none'; }} 
                />
                {canSave && <button className="save-button" onClick={saveProject}>Save</button>}
            </div>

            <div className="sidebar-content">
                {/* View Section */}
                <Section title="View" defaultExpanded={false}>
                        <div className="control-group">
                            <div className="control-label">
                                <span>Detail</span>
                            </div>
                            <div className="slider-container">
                                <span>Low</span>
                                <input 
                                    type="range" 
                                    min="100000" 
                                    max="10000000" 
                                    step="100000" 
                                    value={pointBudget} 
                                    onChange={handlePointBudgetChange} 
                                />
                                <span>High</span>
                            </div>
                            <div style={{ textAlign: 'center', marginTop: 5 }} className="control-value">
                                {pointBudget.toLocaleString()}
                            </div>
                        </div>

                        <div className="control-group">
                            <label style={{ display: 'flex', alignItems: 'center', cursor: 'pointer' }}>
                                <span style={{ marginRight: 10, fontWeight: 500 }}>Lighting</span>
                                <input 
                                    type="checkbox" 
                                    checked={edlEnabled} 
                                    onChange={handleEdlToggle} 
                                    style={{ accentColor: '#3B82F6' }}
                                />
                                <span style={{ marginLeft: 5 }}>Enable</span>
                            </label>
                        </div>

                        {edlEnabled && (
                            <>
                                <div className="control-group">
                                    <div className="control-label">
                                        <span>Radius</span>
                                        <span className="control-value">{edlRadius.toFixed(1)}</span>
                                    </div>
                                    <input 
                                        type="range" 
                                        min="1" 
                                        max="4" 
                                        step="0.1" 
                                        value={edlRadius} 
                                        onChange={handleEdlRadiusChange} 
                                        style={{ width: '100%' }}
                                    />
                                </div>

                                <div className="control-group">
                                    <div className="control-label">
                                        <span>Strength</span>
                                        <span className="control-value">{edlStrength.toFixed(1)}</span>
                                    </div>
                                    <input 
                                        type="range" 
                                        min="0" 
                                        max="5" 
                                        step="0.1" 
                                        value={edlStrength} 
                                        onChange={handleEdlStrengthChange} 
                                        style={{ width: '100%' }}
                                    />
                                </div>
                            </>
                        )}
                </Section>

                {/* Tools Section */}
                <Section title="Tools" defaultExpanded={false}>
                        <ul className="tools-list">
                            <li className="tool-item" onClick={startPointMeasurement}>
                                <div className="tool-icon-circle" style={{ background: '#2FBF71' }}></div>
                                <span>Point</span>
                            </li>
                            <li className="tool-item" onClick={startDistanceMeasurement}>
                                <img src={`${Potree.resourcePath}/icons/distance.svg`} className="tool-icon" style={{ filter: 'invert(58%) sepia(61%) saturate(452%) hue-rotate(97deg) brightness(91%) contrast(92%)' }} alt=""/>
                                <span>Measure Distance</span>
                            </li>
                            <li className="tool-item" onClick={startProfile}>
                                <img src={`${Potree.resourcePath}/icons/profile.svg`} className="tool-icon" style={{ filter: 'invert(87%) sepia(86%) saturate(1495%) hue-rotate(359deg) brightness(102%) contrast(104%)' }} alt=""/>
                                <span>Cross-Section</span>
                            </li>
                        </ul>
                </Section>

                {/* Profile Settings - Only visible when a profile is selected */}
                {measurements.some(m => m.name === 'Cross-Section') && (
                    <div className="section">
                        <div className="section-header">Cross-Section Settings</div>
                        <div className="section-content">
                            <div className="control-group">
                                <div className="control-label">Width</div>
                                <input 
                                    type="range" 
                                    min="0.1" 
                                    max="50" 
                                    step="0.1" 
                                    defaultValue="5"
                                    onChange={(e) => {
                                        const width = parseFloat(e.target.value);
                                        viewer.scene.profiles.forEach(profile => {
                                            profile.setWidth(width);
                                        });
                                    }}
                                    style={{ width: '100%' }}
                                />
                            </div>
                            <div className="control-group">
                                <button 
                                    className="save-button" 
                                    style={{ fontSize: '14px', padding: '5px' }}
                                    onClick={() => {
                                        // Toggle 2D profile view
                                        // This typically requires Potree's ProfileWindow which might need to be implemented or accessed
                                        // For now, let's try to access the existing one if available
                                        if (viewer.profileWindow) {
                                            viewer.profileWindow.show();
                                            // Select the first profile if any
                                            if (viewer.scene.profiles.length > 0) {
                                                viewer.profileWindowController.setProfile(viewer.scene.profiles[0]);
                                            }
                                        } else {
                                            alert("2D Profile Window not initialized in this custom viewer.");
                                        }
                                    }}
                                >
                                    Show 2D Profile
                                </button>
                            </div>
                        </div>
                    </div>
                )}

                {/* Scene Section */}
                <Section title="Scene" defaultExpanded={true}>
                    <div style={{ paddingLeft: 0 }}>
                        
                        {/* Point Clouds Hierarchy */}
                        <TreeItem 
                            label="Point Clouds" 
                            visible={pointclouds.length > 0 && pointclouds.every(p => p.visible)}
                            onToggle={(v) => {
                                pointclouds.forEach(p => p.visible = v);
                                forceUpdate();
                            }}
                            icon={<img src={`${Potree.resourcePath}/icons/cloud.svg`} width="16" alt=""/>}
                        >
                            {Object.entries(groupedPointClouds).map(([groupName, pcs]) => (
                                <TreeItem
                                    key={groupName}
                                    label={groupName}
                                    visible={pcs.every(p => p.visible)}
                                    onToggle={(v) => {
                                        pcs.forEach(p => p.visible = v);
                                        forceUpdate();
                                    }}
                                    icon={<img src={`${Potree.resourcePath}/icons/cloud.svg`} width="16" alt=""/>}
                                >
                                    {pcs.map((pc, i) => (
                                        <TreeItem 
                                            key={pc.uuid || i}
                                            label={pc.name || `Point Cloud ${i}`}
                                            visible={pc.visible}
                                            onToggle={(v) => {
                                                pc.visible = v;
                                                forceUpdate();
                                            }}
                                            action={<GearIcon />}
                                            onAction={() => setActivePointCloud(pc)}
                                        />
                                    ))}
                                </TreeItem>
                            ))}
                        </TreeItem>

                        {/* Annotations */}
                        <TreeItem 
                            label="Annotations"
                            visible={true} // Simplified
                            onToggle={() => {}}
                            icon={<img src={`${Potree.resourcePath}/icons/annotation.svg`} width="16" alt=""/>}
                            action={<div className="add-button" title="Add Annotation">+</div>}
                            onAction={startAnnotation}
                        >
                            {annotations.map((ann, i) => (
                                <TreeItem 
                                    key={i}
                                    label={ann.title}
                                    visible={ann.visible}
                                    onToggle={(v) => {
                                        ann.visible = v;
                                        forceUpdate();
                                    }}
                                />
                            ))}
                        </TreeItem>

                        {/* Overlays (Placeholder for now as logic is complex) */}
                        <TreeItem 
                            label="Overlays"
                            visible={true}
                            onToggle={() => {}}
                            icon={<img src={`${Potree.resourcePath}/icons/volume.svg`} width="16" alt=""/>}
                            action={<div className="add-button" title="Add Overlay">+</div>}
                            onAction={() => alert("Add Overlay logic to be implemented")}
                        >
                            {/* Overlay items would go here */}
                        </TreeItem>

                        {/* Measurements */}
                        <TreeItem 
                            label="Measurements"
                            visible={measurements.every(m => m.visible)}
                            onToggle={(v) => {
                                measurements.forEach(m => m.visible = v);
                                forceUpdate();
                            }}
                            icon={<img src={`${Potree.resourcePath}/icons/distance.svg`} width="16" alt=""/>}
                        >
                            {measurements.map((m, i) => (
                                <TreeItem 
                                    key={m.uuid}
                                    label={m.name}
                                    visible={m.visible}
                                    onToggle={(v) => {
                                        m.visible = v;
                                        forceUpdate();
                                    }}
                                />
                            ))}
                        </TreeItem>

                    </div>
                </Section>
            </div>
            
            {activePointCloud && (
                <PropertiesModal 
                    pointcloud={activePointCloud} 
                    onClose={() => setActivePointCloud(null)}
                    onUpdate={forceUpdate}
                />
            )}
        </div>
    );
};

export default Sidebar;

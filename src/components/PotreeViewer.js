/* global Potree, $, THREE */
import React, { useEffect, useRef, useState } from 'react';
import Sidebar from './Sidebar';

const PotreeViewer = () => {
    const renderAreaRef = useRef(null);
    const [viewer, setViewer] = useState(null);

    useEffect(() => {
        if (!renderAreaRef.current) return;

        // Ensure Potree is loaded
        if (typeof Potree === 'undefined') {
            console.error('Potree is not loaded!');
            return;
        }

        try {
            console.log('Initializing Potree Viewer...');
            
            // Set Potree paths
            // Use window.location.origin to ensure absolute path if PUBLIC_URL is relative/empty
            const publicPath = process.env.PUBLIC_URL || '';
            const scriptPath = `${window.location.origin}${publicPath}/build/potree/`;
            const resourcePath = `${window.location.origin}${publicPath}/build/potree/resources`;
            
            Potree.scriptPath = scriptPath;
            Potree.resourcePath = resourcePath;
            
            console.log('Potree paths set:', { scriptPath, resourcePath });

        // Initialize Potree Viewer
        try {
            const pViewer = new Potree.Viewer(renderAreaRef.current);
            
            pViewer.setEDLEnabled(true);
            pViewer.setEDLRadius(1.4);
            pViewer.setEDLStrength(0.4);
            pViewer.setFOV(60);
            pViewer.setPointBudget(2_000_000);
            
            // Set a visible background initially to debug
            pViewer.setBackground("gradient"); 
            
            pViewer.setDescription("Enhanced Potree Viewer with Elevation-based Coloring");
            
            // Commenting out loadGUI as it often causes 'prepend' errors in React environments
            // where the default Potree sidebar conflicts with custom React sidebars.
            /*
            pViewer.loadGUI(() => {
                pViewer.setLanguage('en');
            });
            */
            
            // Pretend GUI is loaded to prevent core Potree from complaining
            pViewer.guiLoaded = true;

            // Initialize Profile Window (minimal GUI component needed for cross-sections)
            const profileHtmlPath = new URL(`${Potree.scriptPath}/profile.html`).href;
            console.log('Loading profile window from:', profileHtmlPath);
            
            // Use jQuery to load the profile HTML and initialize the ProfileWindow
            // We need to wrap it in a div first, then append its children to body
            $('<div style="display:none">').load(profileHtmlPath, function() {
                const elProfile = $(this);
                $(document.body).append(elProfile.children());
                
                // Initialize ProfileWindow and Controller on the viewer instance
                pViewer.profileWindow = new Potree.ProfileWindow(pViewer);
                pViewer.profileWindowController = new Potree.ProfileWindowController(pViewer);

                // Make the profile window draggable and resizable using jQuery UI
                $('#profile_window').draggable({
                    handle: $('#profile_titlebar'),
                    containment: $(document.body)
                });
                $('#profile_window').resizable({
                    containment: $(document.body),
                    handles: 'n, e, s, w'
                });
                
                console.log('Profile window initialized successfully');
            });

            // Initialize minimal components needed for viewer loop to function correctly
            // Some parts of Potree expect certain UI elements or sliders to exist
            // We can stub the necessary parts if the full sidebar isn't used
            
            // Load Point Clouds
            loadAllPointClouds(pViewer);

            // Initialize Custom Annotation Tool
            if (typeof window.initAnnotationTool === 'function') {
                console.log('Initializing Custom Annotation Tool...');
                window.initAnnotationTool(pViewer, "1", true);
                
                // Optional: Load existing annotations
                if (typeof window.loadAnnotationsFromServer === 'function') {
                    window.loadAnnotationsFromServer();
                }
            }

            setViewer(pViewer);
            console.log('Potree Viewer initialized successfully');
        } catch(e) {
            console.error("Potree initialization failed", e);
        }

        } catch (error) {
            console.error('Error initializing Potree Viewer:', error);
        }

        return () => {
            // Cleanup if necessary
        };
    }, []);

    const createStyledAnnotation = (args) => {
        let annotation = new Potree.Annotation({
            position: args.position,
            title: args.title,
            description: args.description || '',
            cameraPosition: args.cameraPosition,
            cameraTarget: args.cameraTarget,
            radius: args.radius
        });
        
        // Add data attribute for CSS styling
        if (args.type) {
            annotation.domElement.find('.annotation-titlebar').attr('data-type', args.type);
        }
        
        // Add icon if provided
        if (args.icon) {
            let iconEl = $(`<img src="${args.icon}" style="width: 16px; height: 16px; margin-right: 6px; vertical-align: middle;" />`);
            annotation.elTitle.prepend(iconEl);
        }
        
        return annotation;
    };

    const configurePointCloudMaterial = (pointcloud) => {
        let material = pointcloud.material;
        material.size = 1;
        material.pointSizeType = Potree.PointSizeType.ADAPTIVE;
        material.shape = Potree.PointShape.CIRCLE;
        
        // Set elevation-based coloring (blue to red gradient)
        material.activeAttributeName = "elevation";
        material.gradient = Potree.Gradients.SPECTRAL;  // Blue to red gradient
        
        // Calculate elevation range from point cloud
        pointcloud.updateMatrixWorld();
        let box = pointcloud.pcoGeometry.tightBoundingBox.clone();
        box.applyMatrix4(pointcloud.matrixWorld);
        
        // Set elevation range for proper color mapping
        material.elevationRange = [box.min.z, box.max.z];
        
        return pointcloud;
    };

    const loadAllPointClouds = async (viewer) => {
        let scene = viewer.scene;
        let allPointClouds = [];
        
        let pointclouds = [
            {
                url: "pointclouds/lion_takanawa/cloud.js",
                name: "Lion Takanawa (Potree)",
                type: "potree"
            },
            {
                url: "pointclouds/lion_takanawa.copc.laz",
                name: "Lion Takanawa (COPC)",
                type: "copc"
            }
        ];
        
        // Use absolute paths for point clouds
        const publicPath = process.env.PUBLIC_URL || '';
        const basePath = `${window.location.origin}${publicPath}/`;

        let promises = pointclouds.map(async p => {
            const fullUrl = `${basePath}${p.url}`;
            console.log(`Checking availability: ${p.name} at ${fullUrl}`);
            
            try {
                const response = await fetch(fullUrl, { method: 'HEAD' });
                if (!response.ok) {
                    throw new Error(`HTTP error! status: ${response.status}`);
                }
                console.log(`✓ File is reachable: ${p.name}`);
            } catch (e) {
                console.warn(`! File might not be reachable: ${p.name}`, e);
                // We still try to load it as HEAD might fail while GET succeeds on some servers
            }

            console.log(`Loading point cloud: ${p.name} from ${fullUrl}`);
            return Potree.loadPointCloud(fullUrl, p.name).then(e => {
                let pointcloud = e.pointcloud;
                pointcloud.name = p.name;
                
                configurePointCloudMaterial(pointcloud);
                
                scene.addPointCloud(pointcloud);
                allPointClouds.push(pointcloud);
                
                console.log(`[Potree] ✓ Successfully loaded: ${p.name}`);
                return pointcloud;
            }).catch(error => {
                console.error(`✗ Error loading ${p.name} from ${fullUrl}:`, error);
                return null;
            });
        });
        
        await Promise.all(promises);
        
        if (allPointClouds.length > 0) {
            viewer.fitToScreen();
            // Force a render loop update
            // viewer.loopComputer.compute(); // Not directly accessible, but setView causes update
        } else {
            console.warn("No point clouds were loaded successfully.");
        }
    };

    return (
        <div className="potree_container" style={{ position: 'absolute', width: '100%', height: '100%', left: 0, top: 0, overflow: 'hidden' }}>
            <div id="potree_render_area" ref={renderAreaRef} style={{ width: '100%', height: '100%', position: 'absolute', background: '#000', zIndex: 1 }}></div>
            <div id="potree_sidebar_container" style={{ display: 'none' }}></div>
            {viewer && (
                <div style={{ position: 'absolute', zIndex: 10000, top: 0, left: 0, width: '100%', height: '100%', pointerEvents: 'none' }}>
                    <Sidebar viewer={viewer} />
                </div>
            )}
        </div>
    );
};

export default PotreeViewer;
import React, { useEffect, useRef, useState } from 'react';
import Sidebar from './Sidebar';

const PotreeViewer = () => {
    const renderAreaRef = useRef(null);
    const [viewer, setViewer] = useState(null);

    const [isAnnotationModeActive, setIsAnnotationModeActive] = useState(false);

    useEffect(() => {
        const interval = setInterval(() => {
            if (window.annotationTool) {
                if (isAnnotationModeActive !== window.annotationTool.enabled) {
                    setIsAnnotationModeActive(window.annotationTool.enabled);
                }
            }
        }, 500);
        return () => clearInterval(interval);
    }, [isAnnotationModeActive]);

    useEffect(() => {
        if (!renderAreaRef.current) return;

        // Ensure Potree is loaded
        if (typeof Potree === 'undefined') {
            console.error('Potree is not loaded!');
            return;
        }

        // Polyfill for i18n if jquery-i18next is not loaded
        if (window.$ && !window.$.fn.i18n) {
            window.$.fn.i18n = function() {
                return this;
            };
            console.log('Added dummy $.fn.i18n polyfill');
        }

        try {
            console.log('Initializing Potree Viewer...');
            
            // Set Potree paths
            // Use window.location.origin to ensure absolute path if PUBLIC_URL is relative/empty
            const publicPath = process.env.PUBLIC_URL || '';
            // Ensure publicPath starts with / if not empty
            const formattedPublicPath = (publicPath && !publicPath.startsWith('/')) ? `/${publicPath}` : publicPath;
            const scriptPath = `${window.location.origin}${formattedPublicPath}/build/potree/`;
            const resourcePath = `${window.location.origin}${formattedPublicPath}/build/potree/resources`;
            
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
            // Use a safer path joining method
            const baseUrl = Potree.scriptPath.endsWith('/') ? Potree.scriptPath : `${Potree.scriptPath}/`;
            const profileHtmlPath = `${baseUrl}profile.html`;
            console.log('Attempting to load profile window from:', profileHtmlPath);
            
            // Use jQuery to load the profile HTML and initialize the ProfileWindow
            // We need to wrap it in a div first, then append its children to body
            $('<div style="display:none">').load(profileHtmlPath, function(response, status, xhr) {
                if (status === "error") {
                    console.error('Failed to load profile.html:', xhr.status, xhr.statusText);
                    return;
                }

                console.log('profile.html loaded successfully');
                const elProfile = $(this);
                
                // Ensure #profile_window is not already in body to avoid duplicates
                if ($('#profile_window').length === 0) {
                    $(document.body).append(elProfile.children());
                    console.log('#profile_window appended to body');
                } else {
                    console.log('#profile_window already exists in body');
                }
                
                try {
                    // Give it a tiny bit of time to ensure DOM is ready
                    setTimeout(() => {
                        console.log('Checking Potree availability...', {
                            hasPotree: typeof Potree !== 'undefined',
                            availableKeys: typeof Potree !== 'undefined' ? Object.keys(Potree).filter(k => k.includes('Profile')) : []
                        });

                        // Initialize ProfileWindow and Controller on the viewer instance
                        if (typeof Potree.ProfileWindow === 'function') {
                            pViewer.profileWindow = new Potree.ProfileWindow(pViewer);
                            pViewer.profileWindowController = new Potree.ProfileWindowController(pViewer);
                            console.log('ProfileWindow and Controller initialized successfully on pViewer');
                        } else {
                            console.error('Potree.ProfileWindow is not a function/constructor. Available Potree keys:', typeof Potree !== 'undefined' ? Object.keys(Potree) : 'Potree is undefined');
                            
                            // Fallback: Check if it's on window.Potree
                            if (window.Potree && typeof window.Potree.ProfileWindow === 'function') {
                                pViewer.profileWindow = new window.Potree.ProfileWindow(pViewer);
                                pViewer.profileWindowController = new window.Potree.ProfileWindowController(pViewer);
                                console.log('ProfileWindow initialized via window.Potree');
                            }
                        }

                        // Make the profile window draggable and resizable using jQuery UI
                        const $profileWindow = $('#profile_window');
                        if ($profileWindow.length > 0) {
                            if (typeof $profileWindow.draggable === 'function') {
                                $profileWindow.draggable({
                                    handle: $('#profile_titlebar'),
                                    containment: $(document.body)
                                });
                                console.log('Profile window made draggable');
                            }
                            if (typeof $profileWindow.resizable === 'function') {
                                $profileWindow.resizable({
                                    containment: $(document.body),
                                    handles: 'n, e, s, w'
                                });
                                console.log('Profile window made resizable');
                            }
                        } else {
                            console.error('#profile_window element not found after loading profile.html');
                        }
                        
                        console.log('Profile window initialization sequence completed');
                        // Force a re-render of the Sidebar
                        window.dispatchEvent(new Event('potree_profile_initialized'));
                    }, 200);
                } catch (err) {
                    console.error('Error during ProfileWindow initialization:', err);
                }
            });

            // Initialize minimal components needed for viewer loop to function correctly
            // Some parts of Potree expect certain UI elements or sliders to exist
            // We can stub the necessary parts if the full sidebar isn't used
            
            // Load Point Clouds
            loadAllPointClouds(pViewer);

            // Initialize Custom Annotation Tool
            if (typeof window.initAnnotationTool === 'function') {
                console.log('Initializing Custom Annotation Tool...');
                // Parameters: viewer, viewerId, userCanEdit, showFloatingButton
                window.initAnnotationTool(pViewer, "1", true, false);
                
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

    const startAnnotation = () => {
        if (!viewer) return;
        
        // Use the custom annotation tool's toggle function if available
        if (typeof window.toggleAnnotationMode === 'function') {
            window.toggleAnnotationMode();
            // Update local state to reflect global mode
            if (window.annotationTool) {
                setIsAnnotationModeActive(window.annotationTool.enabled);
            }
        } else {
            // Fallback to default Potree annotation tool
            viewer.annotationTool.startInsertion();
        }
    };

    return (
        <div className="potree_container" style={{ position: 'absolute', width: '100%', height: '100%', left: 0, top: 0, overflow: 'hidden' }}>
            <div id="potree_render_area" ref={renderAreaRef} style={{ width: '100%', height: '100%', position: 'absolute', background: '#000', zIndex: 1 }}></div>
            <div id="potree_sidebar_container" style={{ display: 'none' }}></div>
            
            {viewer && (
                <div style={{ 
                    position: 'absolute', 
                    top: '20px', 
                    right: '20px', 
                    zIndex: 10001,
                    display: 'flex',
                    gap: '10px'
                }}>
                    <button 
                        onClick={startAnnotation}
                        style={{
                            width: '50px',
                            height: '50px',
                            borderRadius: '50%',
                            backgroundColor: isAnnotationModeActive ? '#28a745' : 'white',
                            color: isAnnotationModeActive ? 'white' : 'black',
                            border: 'none',
                            boxShadow: '0 4px 15px rgba(0,0,0,0.4)',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            transition: 'all 0.3s cubic-bezier(0.175, 0.885, 0.32, 1.275)'
                        }}
                        title="Add Annotation"
                    >
                        <svg viewBox="0 0 384 512" width="26" height="26" style={{ display: 'block' }}>
                            <path fill="currentColor" d="M172.268 501.67C26.97 291.031 0 269.413 0 192 0 85.961 85.961 0 192 0s192 85.961 192 192c0 77.413-26.97 99.031-172.268 309.67-9.535 13.774-29.93 13.773-39.464 0zM192 272c44.183 0 80-35.817 80-80s-35.817-80-80-80-80 35.817-80 80 35.817 80 80 80z"/>
                        </svg>
                    </button>
                </div>
            )}

            {viewer && (
                <div style={{ position: 'absolute', zIndex: 10000, top: 0, left: 0, width: '100%', height: '100%', pointerEvents: 'none' }}>
                    <Sidebar viewer={viewer} />
                </div>
            )}
        </div>
    );
};

export default PotreeViewer;


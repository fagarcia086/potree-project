/* global Potree */
import React, { useState, useEffect, useCallback } from "react";
import "./Sidebar.css";

// SVG Icons as components
const GearIcon = () => (
  <svg className="gear-icon" viewBox="0 0 24 24">
    <path d="M19.14,12.94c0.04-0.3,0.06-0.61,0.06-0.94c0-0.32-0.02-0.64-0.07-0.94l2.03-1.58c0.18-0.14,0.23-0.41,0.12-0.61 l-1.92-3.32c-0.12-0.22-0.37-0.29-0.59-0.22l-2.39,0.96c-0.5-0.38-1.03-0.7-1.62-0.94L14.4,2.81c-0.04-0.24-0.24-0.41-0.48-0.41 h-3.84c-0.24,0-0.43,0.17-0.47,0.41L9.25,5.35C8.66,5.59,8.12,5.92,7.63,6.29L5.24,5.33c-0.22-0.08-0.47,0-0.59,0.22L2.74,8.87 C2.62,9.08,2.66,9.34,2.86,9.48l2.03,1.58C4.84,11.36,4.8,11.69,4.8,12s0.02,0.64,0.07,0.94l-2.03,1.58 c-0.18,0.14-0.23,0.41-0.12,0.61l1.92,3.32c0.12,0.22,0.37,0.29,0.59,0.22l2.39-0.96c0.5,0.38,1.03,0.7,1.62,0.94l0.36,2.54 c0.05,0.24,0.24,0.41,0.48,0.41h3.84c0.24,0,0.44-0.17,0.47-0.41l0.36-2.54c0.59-0.24,1.13-0.56,1.62-0.94l2.39,0.96 c0.22,0.08,0.47,0,0.59-0.22l1.92-3.32c0.12-0.22,0.07-0.47-0.12-0.61L19.14,12.94z M12,15.6c-1.98,0-3.6-1.62-3.6-3.6 s1.62-3.6,3.6-3.6s3.6,1.62,3.6,3.6S13.98,15.6,12,15.6z" />
  </svg>
);

const ViewIcon = () => (
  <svg
    className="section-icon"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
  >
    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>
    <circle cx="12" cy="12" r="3"></circle>
  </svg>
);

const ToolsIcon = () => (
  <svg
    className="section-icon"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
  >
    <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"></path>
  </svg>
);

const SceneIcon = () => (
  <svg
    className="section-icon"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
  >
    <polygon points="12 2 2 7 12 12 22 7 12 2"></polygon>
    <polyline points="2 17 12 22 22 17"></polyline>
    <polyline points="2 12 12 17 22 12"></polyline>
  </svg>
);

const TreeItem = ({
  label,
  visible,
  onToggle,
  children,
  icon,
  action,
  onAction,
}) => {
  const [expanded, setExpanded] = useState(true);

  return (
    <div className="tree-node">
      <div className="tree-item">
        {children && children.length > 0 && (
          <div className="tree-toggle" onClick={() => setExpanded(!expanded)}>
            {expanded ? "▼" : "▶"}
          </div>
        )}
        {(!children || children.length === 0) && (
          <div className="tree-spacer"></div>
        )}

        <input
          type="checkbox"
          className="tree-checkbox"
          checked={visible}
          onChange={(e) => onToggle(e.target.checked)}
        />

        {icon && <div className="tree-icon">{icon}</div>}

        <div className="tree-label" title={label}>
          {label}
        </div>

        {action && (
          <div
            className="tree-action"
            onClick={(e) => {
              e.stopPropagation();
              onAction && onAction(e);
            }}
          >
            {action}
          </div>
        )}
      </div>
      {children && expanded && <div className="tree-children">{children}</div>}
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
    setTick((t) => t + 1);
    onUpdate();
  };

  const handleMouseDown = (e) => {
    setIsDragging(true);
    setDragOffset({
      x: e.clientX - position.x,
      y: e.clientY - position.y,
    });
  };

  const handleMouseMove = useCallback(
    (e) => {
      if (isDragging) {
        setPosition({
          x: e.clientX - dragOffset.x,
          y: e.clientY - dragOffset.y,
        });
      }
    },
    [isDragging, dragOffset],
  );

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  useEffect(() => {
    if (isDragging) {
      window.addEventListener("mousemove", handleMouseMove);
      window.addEventListener("mouseup", handleMouseUp);
    } else {
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup", handleMouseUp);
    }
    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup", handleMouseUp);
    };
  }, [isDragging, handleMouseMove]);

  return (
    <div className="modal-overlay">
      <div
        className="modal-content"
        style={{
          top: position.y,
          left: position.x,
        }}
      >
        <div className="modal-header" onMouseDown={handleMouseDown}>
          <h3 className="modal-title">Properties: {pointcloud.name}</h3>
          <button className="modal-close" onClick={onClose}>
            &times;
          </button>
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
                  <option value="intensity gradient">Intensity Gradient</option>
                  <option value="classification">Classification</option>
                  <option value="return number">Return Number</option>
                  <option value="source id">Source ID</option>
                  <option value="gps time">GPS Time</option>
                  <option value="normal">Normal</option>
                  <option value="matcap">Matcap</option>
                  <option value="indices">Indices</option>
                  <option value="level of detail">Level of Detail</option>
                  <option value="composite">Composite</option>
                </select>
              </div>

              {material.activeAttributeName === "elevation" && (
                <div className="property-group">
                  <label className="property-label">Elevation Range</label>
                  <div className="elevation-range-inputs">
                    <input
                      className="property-input"
                      type="number"
                      value={material.elevationRange[0].toFixed(2)}
                      onChange={(e) => {
                        const val = parseFloat(e.target.value);
                        if (!isNaN(val)) {
                          material.elevationRange = [
                            val,
                            material.elevationRange[1],
                          ];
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
                          material.elevationRange = [
                            material.elevationRange[0],
                            val,
                          ];
                          update();
                        }
                      }}
                    />
                  </div>
                </div>
              )}

              <div className="property-group">
                <label className="property-label">
                  Point Size: {material.size.toFixed(2)}
                </label>
                <input
                  type="range"
                  min="0"
                  max="10"
                  step="0.1"
                  value={material.size}
                  onChange={(e) => {
                    material.size = parseFloat(e.target.value);
                    update();
                  }}
                  className="range-input"
                />
              </div>

              <div className="property-group">
                <label className="property-label">
                  Opacity: {material.opacity.toFixed(2)}
                </label>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.01"
                  value={material.opacity}
                  onChange={(e) => {
                    material.opacity = parseFloat(e.target.value);
                    update();
                  }}
                  className="range-input"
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
                className="checkbox-input"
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
      <div className="section-header" onClick={() => setExpanded(!expanded)}>
        <span>{title}</span>
        <span>{expanded ? "▼" : "▶"}</span>
      </div>
      {expanded && <div className="section-content">{children}</div>}
    </div>
  );
};

const Sidebar = ({ viewer }) => {
  // Sidebar Visibility State
  const [isVisible, setIsVisible] = useState(true);

  useEffect(() => {
    const toggleSidebar = () => {
      setIsVisible((prev) => !prev);
    };

    const quickButtons = document.getElementById("potree_quick_buttons");
    if (quickButtons) {
      quickButtons.addEventListener("click", toggleSidebar);
      quickButtons.style.cursor = "pointer";
    }

    return () => {
      if (quickButtons) {
        quickButtons.removeEventListener("click", toggleSidebar);
      }
    };
  }, []);

  // Appearance State
  const [pointBudget, setPointBudget] = useState(viewer.getPointBudget());
  const [edlEnabled, setEdlEnabled] = useState(viewer.getEDLEnabled());
  const [edlRadius, setEdlRadius] = useState(viewer.getEDLRadius());
  const [edlStrength, setEdlStrength] = useState(viewer.getEDLStrength());

  // Scene State
  const [pointclouds, setPointclouds] = useState([]);
  const [measurements, setMeasurements] = useState([]);
  const [volumes, setVolumes] = useState([]);
  const [annotations, setAnnotations] = useState([]);
  const [activePointCloud, setActivePointCloud] = useState(null);

  // Overlays Hierarchy State
  const [overlays, setOverlays] = useState([
    {
      id: "vectors",
      name: "Vectors",
      visible: true,
      children: [],
    },
  ]);

  const [rootVisibility, setRootVisibility] = useState({
    pointclouds: true,
    annotations: true,
    overlays: true,
    measurements: true,
  });

  // Force update helper
  const [, updateState] = useState();
  const forceUpdate = useCallback(() => updateState({}), []);

  useEffect(() => {
    // Event Listeners for Appearance
    const onPointBudgetChanged = () => setPointBudget(viewer.getPointBudget());
    const onEdlEnabledChanged = () => setEdlEnabled(viewer.getEDLEnabled());
    const onEdlRadiusChanged = () => setEdlRadius(viewer.getEDLRadius());
    const onEdlStrengthChanged = () => setEdlStrength(viewer.getEDLStrength());

    viewer.addEventListener("point_budget_changed", onPointBudgetChanged);
    viewer.addEventListener("use_edl_changed", onEdlEnabledChanged);
    viewer.addEventListener("edl_radius_changed", onEdlRadiusChanged);
    viewer.addEventListener("edl_strength_changed", onEdlStrengthChanged);

    // Event Listeners for Scene
    const updateScene = () => {
      setPointclouds([...viewer.scene.pointclouds]);
      setMeasurements([...viewer.scene.measurements, ...viewer.scene.profiles]);
      const currentVolumes = [...viewer.scene.volumes];
      setVolumes(currentVolumes);

      // Sync hierarchy with Potree volumes (remove if volume was deleted elsewhere)
      setOverlays(prev => {
        const syncNode = (node) => {
          if (node.children) {
            node.children = node.children.filter(child => {
              if (child.potreeObject) {
                return currentVolumes.includes(child.potreeObject);
              }
              syncNode(child);
              return true;
            });
          }
        };
        const newOverlays = [...prev].filter(item => {
          if (item.potreeObject) {
            return currentVolumes.includes(item.potreeObject);
          }
          syncNode(item);
          return true;
        });
        return newOverlays;
      });

      // Annotations are a bit different, need to traverse
      const anns = [];
      viewer.scene.annotations.traverseDescendants((a) => {
        if (a !== viewer.scene.annotations) anns.push(a);
      });
      setAnnotations(anns);
    };

    viewer.scene.addEventListener("pointcloud_added", updateScene);
    viewer.scene.addEventListener("pointcloud_removed", updateScene);
    viewer.scene.addEventListener("measurement_added", updateScene);
    viewer.scene.addEventListener("measurement_removed", updateScene);
    viewer.scene.addEventListener("volume_added", updateScene);
    viewer.scene.addEventListener("volume_removed", updateScene);
    viewer.scene.addEventListener("profile_added", updateScene);
    viewer.scene.addEventListener("profile_removed", updateScene);
    viewer.scene.annotations.addEventListener("annotation_added", updateScene);
    viewer.scene.annotations.addEventListener(
      "annotation_removed",
      updateScene,
    );

    // Initial update
    updateScene();

    return () => {
      viewer.removeEventListener("point_budget_changed", onPointBudgetChanged);
      viewer.removeEventListener("use_edl_changed", onEdlEnabledChanged);
      viewer.removeEventListener("edl_radius_changed", onEdlRadiusChanged);
      viewer.removeEventListener("edl_strength_changed", onEdlStrengthChanged);

      if (viewer.scene) {
        viewer.scene.removeEventListener("pointcloud_added", updateScene);
        viewer.scene.removeEventListener("pointcloud_removed", updateScene);
        viewer.scene.removeEventListener("measurement_added", updateScene);
        viewer.scene.removeEventListener("measurement_removed", updateScene);
        viewer.scene.removeEventListener("volume_added", updateScene);
        viewer.scene.removeEventListener("volume_removed", updateScene);
        viewer.scene.removeEventListener("profile_added", updateScene);
        viewer.scene.removeEventListener("profile_removed", updateScene);
        viewer.scene.annotations.removeEventListener(
          "annotation_added",
          updateScene,
        );
        viewer.scene.annotations.removeEventListener(
          "annotation_removed",
          updateScene,
        );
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
      name: "Point",
    });
  };

  const startDistanceMeasurement = () => {
    viewer.measuringTool.startInsertion({
      showDistances: true,
      showArea: false,
      closed: false,
      name: "Distance",
    });
  };

  const startAreaMeasurement = () => {
    viewer.measuringTool.startInsertion({
      showDistances: true,
      showArea: true,
      closed: true,
      name: "Area",
    });
  };

  const startAngleMeasurement = () => {
    viewer.measuringTool.startInsertion({
      showDistances: false,
      showAngles: true,
      closed: false,
      maxMarkers: 3,
      name: "Angle",
    });
  };

  const startHeightMeasurement = () => {
    viewer.measuringTool.startInsertion({
      showDistances: false,
      showHeight: true,
      closed: false,
      maxMarkers: 2,
      name: "Height",
    });
  };

  const startProfile = () => {
    viewer.profileTool.startInsertion({ name: "Cross-Section" });
  };

  const startAnnotation = () => {
    // Use the custom annotation tool's toggle function if available
    if (typeof window.toggleAnnotationMode === 'function') {
      window.toggleAnnotationMode();
    } else {
      // Fallback to default Potree annotation tool
      viewer.annotationTool.startInsertion();
    }
  };

  const startVolumeInsertion = () => {
    const volume = viewer.volumeTool.startInsertion();
    // When volume is added, it will trigger the 'volume_added' event which updates 'volumes' state
    // We can then find it and add it to our overlays hierarchy if needed, 
    // or just let it be handled by the volumes list.
    // The user wants hierarchy, so let's add it to the root of overlays.
    
    // We'll use a listener or a timeout to catch the new volume since startInsertion is async-ish
    const onVolumeAdded = (e) => {
      const newVolume = e.volume;
      setOverlays(prev => [
        ...prev,
        {
          id: newVolume.uuid,
          name: newVolume.name || "Volume",
          visible: true,
          potreeObject: newVolume
        }
      ]);
      viewer.scene.removeEventListener("volume_added", onVolumeAdded);
    };
    viewer.scene.addEventListener("volume_added", onVolumeAdded);
  };

  const addOverlayGroup = () => {
    const name = prompt("Enter group name:");
    if (name) {
      setOverlays([
        ...overlays,
        {
          id: Date.now().toString(),
          name: name,
          visible: true,
          children: [],
        },
      ]);
    }
  };

  const renderOverlays = (items) => {
    return items.map((item) => (
      <TreeItem
        key={item.id}
        label={item.name}
        visible={item.visible}
        onToggle={(v) => {
          const updateVisibility = (node, visibility) => {
            node.visible = visibility;
            if (node.potreeObject) {
              node.potreeObject.visible = visibility;
            }
            if (node.children) {
              node.children.forEach((child) =>
                updateVisibility(child, visibility),
              );
            }
          };

          const newOverlays = [...overlays];
          const findAndUpdate = (list) => {
            for (let i = 0; i < list.length; i++) {
              if (list[i].id === item.id) {
                updateVisibility(list[i], v);
                return true;
              }
              if (list[i].children && findAndUpdate(list[i].children)) {
                return true;
              }
            }
            return false;
          };
          findAndUpdate(newOverlays);
          setOverlays(newOverlays);
          forceUpdate();
        }}
        action={
          <div style={{ display: "flex", gap: "5px" }}>
            {item.children && (
              <div
                className="add-button"
                title="Add Sub-item"
                onClick={(e) => {
                  e.stopPropagation();
                  const name = prompt("Enter sub-item name:");
                  if (name) {
                    item.children.push({
                      id: Date.now().toString(),
                      name: name,
                      visible: true,
                      children: [],
                    });
                    setOverlays([...overlays]);
                  }
                }}
              >
                +
              </div>
            )}
            <div
              className="delete-button"
              title="Delete"
              onClick={(e) => {
                e.stopPropagation();
                if (window.confirm(`Delete ${item.name}?`)) {
                  if (item.potreeObject) {
                    viewer.scene.removeVolume(item.potreeObject);
                  }

                  const removeNode = (list) => {
                    for (let i = 0; i < list.length; i++) {
                      if (list[i].id === item.id) {
                        list.splice(i, 1);
                        return true;
                      }
                      if (list[i].children && removeNode(list[i].children)) {
                        return true;
                      }
                    }
                    return false;
                  };
                  const newOverlays = [...overlays];
                  removeNode(newOverlays);
                  setOverlays(newOverlays);
                }
              }}
            >
              ×
            </div>
          </div>
        }
      >
        {item.children && renderOverlays(item.children)}
      </TreeItem>
    ));
  };

  const saveProject = () => {
    // Basic save functionality (export to JSON)
    // Similar to Potree.saveProject(viewer)
    const data = Potree.saveProject(viewer);
    const json = JSON.stringify(data, null, 4);
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "potree_project.json";
    a.click();
    URL.revokeObjectURL(url);
  };

  // State for sections to control expansion
  const [expandedSections, setExpandedSections] = useState({
    view: false,
    tools: false,
    scene: true,
  });

  const toggleSection = (section) => {
    if (!isVisible) {
      setIsVisible(true);
      setExpandedSections((prev) => ({ ...prev, [section]: true }));
    } else {
      // Scroll to section or just toggle
      setExpandedSections((prev) => ({ ...prev, [section]: !prev[section] }));
    }
  };

  return (
    <div className="sidebar-wrapper">
      <div className={`sidebar-container ${isVisible ? "" : "collapsed"}`}>
        <div
          className="sidebar-header"
          style={{ padding: isVisible ? "15px" : "10px" }}
        >
          <div
            className="sidebar-header-top"
            style={{ marginBottom: isVisible ? "15px" : "0" }}
          >
            {isVisible && (
              <img
                src={`${Potree.resourcePath}/uai_logo.png`}
                alt="UAI Logo"
                style={{ marginLeft: "15px" }}
                onError={(e) => {
                  e.target.style.display = "none";
                }}
              />
            )}
          </div>
          {isVisible && (
            <button className="save-button" onClick={saveProject}>
              Save
            </button>
          )}
        </div>

        {/* Expanded Content View */}
        {isVisible && (
          <>
            <div className="sidebar-content">
              {/* View Section */}
              <Section title="View" defaultExpanded={expandedSections.view}>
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
                  <div className="control-value slider-value-label">
                    {pointBudget.toLocaleString()}
                  </div>
                </div>

                <div className="control-group">
                  <label className="checkbox-label">
                    <span className="label-text">Lighting</span>
                    <input
                      type="checkbox"
                      checked={edlEnabled}
                      onChange={handleEdlToggle}
                      className="checkbox-accent"
                    />
                    <span className="label-suffix">Enable</span>
                  </label>
                </div>

                {edlEnabled && (
                  <>
                    <div className="control-group">
                      <div className="control-label">
                        <span>Radius</span>
                        <span className="control-value">
                          {edlRadius.toFixed(1)}
                        </span>
                      </div>
                      <input
                        type="range"
                        min="1"
                        max="4"
                        step="0.1"
                        value={edlRadius}
                        onChange={handleEdlRadiusChange}
                        className="range-input"
                      />
                    </div>

                    <div className="control-group">
                      <div className="control-label">
                        <span>Strength</span>
                        <span className="control-value">
                          {edlStrength.toFixed(1)}
                        </span>
                      </div>
                      <input
                        type="range"
                        min="0"
                        max="5"
                        step="0.1"
                        value={edlStrength}
                        onChange={handleEdlStrengthChange}
                        className="range-input"
                      />
                    </div>
                  </>
                )}
              </Section>

              {/* Tools Section */}
              <Section title="Tools" defaultExpanded={expandedSections.tools}>
                <ul className="tools-list">
                  <li className="tool-item" onClick={startPointMeasurement}>
                    <div className="tool-icon-circle icon-circle-green"></div>
                    <span>Point</span>
                  </li>
                  <li className="tool-item" onClick={startDistanceMeasurement}>
                    <img
                      src={`${Potree.resourcePath}/icons/distance.svg`}
                      className="tool-icon icon-filter-distance"
                      alt=""
                    />
                    <span>Distance</span>
                  </li>
                  {/* 
                  <li className="tool-item" onClick={startAreaMeasurement}>
                    <img
                      src={`${Potree.resourcePath}/icons/area.svg`}
                      className="tool-icon icon-filter-area"
                      alt=""
                    />
                    <span>Area</span>
                  </li>
                  <li className="tool-item" onClick={startAngleMeasurement}>
                    <img
                      src={`${Potree.resourcePath}/icons/angle.png`}
                      className="tool-icon icon-filter-angle"
                      alt=""
                    />
                    <span>Angle</span>
                  </li>
                  <li className="tool-item" onClick={startHeightMeasurement}>
                    <img
                      src={`${Potree.resourcePath}/icons/height.svg`}
                      className="tool-icon icon-filter-height"
                      alt=""
                    />
                    <span>Height</span>
                  </li>
                  */}
                  <li className="tool-item" onClick={startProfile}>
                    <img
                      src={`${Potree.resourcePath}/icons/profile.svg`}
                      className="tool-icon icon-filter-profile"
                      alt=""
                    />
                    <span>Cross-Section</span>
                  </li>
                  <li className="tool-item" onClick={startAnnotation}>
                    <img
                      src={`${Potree.resourcePath}/icons/annotation.svg`}
                      className="tool-icon icon-filter-annotation"
                      alt=""
                    />
                    <span>Annotation</span>
                  </li>
                </ul>
              </Section>

              {/* Profile Settings - Only visible when a profile is selected */}
              {measurements.some((m) => m instanceof Potree.Profile) && (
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
                          viewer.scene.profiles.forEach((profile) => {
                            profile.setWidth(width);
                          });
                        }}
                        className="range-input"
                      />
                    </div>
                    <div className="control-group" style={{ display: 'flex', gap: '5px' }}>
                      <button
                        className="save-button save-button-small"
                        onClick={() => {
                          // Toggle 2D profile view
                          if (viewer.profileWindow) {
                            viewer.profileWindow.show();
                            // Select the first profile if any
                            if (viewer.scene.profiles.length > 0) {
                              viewer.profileWindowController.setProfile(
                                viewer.scene.profiles[0],
                              );
                            }
                          } else {
                            alert(
                              "2D Profile Window not initialized in this custom viewer.",
                            );
                          }
                        }}
                      >
                        Show 2D Profile
                      </button>
                      <button
                        className="save-button save-button-small"
                        onClick={() => {
                          // Toggle 3D profile (clipping)
                          if (viewer.clipTask === Potree.ClipTask.SHOW_INSIDE) {
                            viewer.setClipTask(Potree.ClipTask.NONE);
                          } else {
                            viewer.setClipTask(Potree.ClipTask.SHOW_INSIDE);
                          }
                          forceUpdate();
                        }}
                      >
                        {viewer.clipTask === Potree.ClipTask.SHOW_INSIDE ? "Hide 3D Profile" : "Show 3D Profile"}
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Scene Section */}
              <Section title="Scene" defaultExpanded={expandedSections.scene}>
                <div className="scene-content">
                  {/* Point Clouds Hierarchy */}
                  <TreeItem
                    label="Point Clouds"
                    visible={rootVisibility.pointclouds}
                    onToggle={(v) => {
                      setRootVisibility((prev) => ({ ...prev, pointclouds: v }));
                      pointclouds.forEach((pc) => {
                        pc.visible = v;
                        if (pc.subLayersVisible) {
                          Object.keys(pc.subLayersVisible).forEach((k) => {
                            pc.subLayersVisible[k] = v;
                          });
                        }
                      });
                      forceUpdate();
                    }}
                    icon={
                      <img
                        src={`${Potree.resourcePath}/icons/pointcloud.svg`}
                        className="tree-icon-img"
                        alt=""
                      />
                    }
                  >
                    {pointclouds.map((pc, i) => {
                      // Define independent visibility for sub-layers
                      // In a real app, this would be part of the pc object or state
                      if (pc.subLayersVisible === undefined) {
                        pc.subLayersVisible = { sub1: true };
                      }

                      return (
                        <TreeItem
                          key={pc.uuid || i}
                          label={pc.name || `Layer Name ${i + 1}`}
                          visible={pc.visible}
                          onToggle={(v) => {
                            pc.visible = v;
                            // Also toggle children by default when parent is toggled
                            if (pc.subLayersVisible) {
                              Object.keys(pc.subLayersVisible).forEach((k) => {
                                pc.subLayersVisible[k] = v;
                              });
                            }
                            forceUpdate();
                          }}
                          icon={
                            <svg
                              className="tree-icon-img"
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="2"
                            >
                              <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" />
                            </svg>
                          }
                        >
                          <TreeItem
                            label="Sub Layer Name 1"
                            visible={pc.subLayersVisible.sub1}
                            onToggle={(v) => {
                              // Independent sub-layer toggle
                              pc.subLayersVisible.sub1 = v;
                              forceUpdate();
                            }}
                            action={<GearIcon />}
                            onAction={() => setActivePointCloud(pc)}
                          />
                        </TreeItem>
                      );
                    })}
                  </TreeItem>

                  {/* Annotations */}
                  <TreeItem
                    label="Annotations"
                    visible={rootVisibility.annotations}
                    onToggle={(v) => {
                      setRootVisibility((prev) => ({ ...prev, annotations: v }));
                      annotations.forEach((ann) => (ann.visible = v));
                      forceUpdate();
                    }}
                    icon={
                      <img
                        src={`${Potree.resourcePath}/icons/annotation.svg`}
                        className="tree-icon-img"
                        alt=""
                      />
                    }
                    action={
                      <div className="add-button" title="Add Annotation">
                        +
                      </div>
                    }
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

                  {/* Overlays Hierarchy - Commented out for this project as requested */}
                  {/* 
                  <TreeItem
                    label="Overlays"
                    visible={rootVisibility.overlays}
                    onToggle={(v) => {
                      setRootVisibility((prev) => ({ ...prev, overlays: v }));
                      const newOverlays = overlays.map((o) => {
                        const updateNode = (node, visibility) => {
                          node.visible = visibility;
                          if (node.potreeObject) {
                            node.potreeObject.visible = visibility;
                          }
                          if (node.children) {
                            node.children.forEach((c) =>
                              updateNode(c, visibility),
                            );
                          }
                          return node;
                        };
                        return updateNode({ ...o }, v);
                      });
                      setOverlays(newOverlays);
                      forceUpdate();
                    }}
                    icon={
                      <img
                        src={`${Potree.resourcePath}/icons/volume.svg`}
                        className="tree-icon-img"
                        alt=""
                      />
                    }
                    action={
                      <div style={{ display: "flex", gap: "5px" }}>
                        <div
                          className="add-button"
                          title="Add Volume (Potree functionality)"
                          onClick={(e) => {
                            e.stopPropagation();
                            startVolumeInsertion();
                          }}
                        >
                          +
                        </div>
                        <div
                          className="add-button"
                          title="Add Group"
                          onClick={(e) => {
                            e.stopPropagation();
                            addOverlayGroup();
                          }}
                          style={{ fontSize: "12px" }}
                        >
                          📁
                        </div>
                      </div>
                    }
                  >
                    {renderOverlays(overlays)}
                  </TreeItem>
                  */}

                  {/* Measurements */}
                  <TreeItem
                    label="Measurements"
                    visible={rootVisibility.measurements}
                    onToggle={(v) => {
                      setRootVisibility((prev) => ({ ...prev, measurements: v }));
                      measurements.forEach((m) => (m.visible = v));
                      forceUpdate();
                    }}
                    icon={
                      <img
                        src={`${Potree.resourcePath}/icons/distance.svg`}
                        className="tree-icon-img"
                        alt=""
                      />
                    }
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
                        action={
                          <div style={{ display: "flex", gap: "5px" }}>
                            {m instanceof Potree.Profile && (
                              <>
                                <div
                                  className="tree-action-button"
                                  title="Show 2D Profile"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    if (viewer.profileWindow) {
                                      viewer.profileWindow.show();
                                      viewer.profileWindowController.setProfile(m);
                                    }
                                  }}
                                  style={{ cursor: 'pointer', fontSize: '14px' }}
                                >
                                  📈
                                </div>
                                <div
                                  className="tree-action-button"
                                  title="Show 3D Profile (Clipping)"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    if (viewer.clipTask === Potree.ClipTask.SHOW_INSIDE) {
                                      viewer.setClipTask(Potree.ClipTask.NONE);
                                    } else {
                                      viewer.setClipTask(Potree.ClipTask.SHOW_INSIDE);
                                    }
                                    forceUpdate();
                                  }}
                                  style={{ 
                                    cursor: 'pointer', 
                                    fontSize: '14px',
                                    color: viewer.clipTask === Potree.ClipTask.SHOW_INSIDE ? '#4CAF50' : 'inherit'
                                  }}
                                >
                                  ✂️
                                </div>
                              </>
                            )}
                            <div
                              className="delete-button"
                              title="Delete Measurement"
                              onClick={(e) => {
                                e.stopPropagation();
                                if (window.confirm(`Delete ${m.name}?`)) {
                                  if (viewer.scene.measurements.includes(m)) {
                                    viewer.scene.removeMeasurement(m);
                                  } else if (viewer.scene.profiles.includes(m)) {
                                    viewer.scene.removeProfile(m);
                                  }
                                  forceUpdate();
                                }
                              }}
                            >
                              ×
                            </div>
                          </div>
                        }
                      />
                    ))}
                  </TreeItem>
                </div>
              </Section>
            </div>
          </>
        )}

        {activePointCloud && (
          <PropertiesModal
            pointcloud={activePointCloud}
            onClose={() => setActivePointCloud(null)}
            onUpdate={forceUpdate}
          />
        )}
      </div>
      <div
        className={`sidebar-toggle-button ${isVisible ? "expanded" : ""}`}
        onClick={() => setIsVisible(!isVisible)}
        title={isVisible ? "Collapse Sidebar" : "Expand Sidebar"}
        style={{ flexShrink: 0 }}
      >
        <svg
          width="24"
          height="24"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <line x1="3" y1="12" x2="21" y2="12"></line>
          <line x1="3" y1="6" x2="21" y2="6"></line>
          <line x1="3" y1="18" x2="21" y2="18"></line>
        </svg>
      </div>
    </div>
  );
};

export default Sidebar;
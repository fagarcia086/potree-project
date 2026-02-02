let annotationTool = {
    viewerId: "",
    viewer: null,
    enabled: false,
    currentPosition: null,
    currentAnnotation: null,
    isEdit: false,
    modal: null,
    colorMap: { text: 0x4040AD, image: 0x70ba59, video: 0xb24f4b },
    iconMap: {
        text: '<i class="fas fa-comment-dots text-primary" title="Text Note"></i>',
        image: '<i class="fas fa-image text-success" title="Image"></i>',
        video: '<i class="fas fa-video text-danger" title="Video"></i>'
    },
    apiBaseUrl: window.location.origin + "/ThreeDViewers"
};

if(typeof elementFullscreen !== 'function'){
    function elementFullscreen(el) {
        if (document.fullscreenElement) {
            document.exitFullscreen();
        } else {
            if (el.requestFullscreen) {
                el.requestFullscreen();
            } else {
                var real = $(el)[0];
                real.requestFullscreen();
            }

        }
    }    
}

function setImage(imagePath, title) {
    if (typeof imagePath !== "undefined" || typeof title !== "undefined") {
        return `<img onclick="elementFullscreen(this)" title="Toggle Fullscreen" style="cursor:pointer;display:block;max-width:500px;max-height:500px;width:auto;height:auto;" src="${imagePath}" alt="${title}">`

    } else {
        return `<div>Image Path or Alias not set</div>`
    }
}
// ———————————————————————— UI & MODAL ————————————————————————
function initAnnotationTool(viewer,viewerId,userCanEdit, showFloatingButton = false) {
    annotationTool.viewer = viewer;
    annotationTool.viewerId = viewerId;
    if (userCanEdit) {
        if (showFloatingButton) {
            createAnnotationButton();
        }
        createAnnotationModal();
        bindClickEvents();
    }
    disableDefaultAnnotation();
    //setTimeout(initAllVideoPlayers, 1500); // First run
}

// ———————————————————————— UPGRADED showStatus — LIVE + UNDER BUTTON ————————————————————————
function showStatus(msg) {
    if (!annotationTool.statusEl) {
        annotationTool.statusEl = document.createElement("div");
        Object.assign(annotationTool.statusEl.style, {
            position: "fixed",
            top: "60px",                    // ← Right under your button (15px top + 50px button + 15px gap)
            right: "15px",
            background: "rgba(0,0,0,0.9)",
            color: "#0ff",
            padding: "10px 18px",
            borderRadius: "10px",
            fontFamily: "monospace",
            fontSize: "14px",
            fontWeight: "bold",
            zIndex: 9999,
            pointerEvents: "none",
            boxShadow: "0 4px 20px rgba(0,0,0,0.6)",
            opacity: "0",
            transition: "opacity 0.3s ease",
            textAlign: "center",
            minWidth: "240px"
        });
        document.body.appendChild(annotationTool.statusEl);
    }

    annotationTool.statusEl.textContent = msg;
    annotationTool.statusEl.style.opacity = msg ? "1" : "0";
}

// Get the real-world offset Potree uses internally
function getPotreeOffset() {
    const scene = annotationTool.viewer.scene;
    const translation = (scene.getSceneTranslation && typeof scene.getSceneTranslation === 'function') 
        ? scene.getSceneTranslation() 
        : (scene.scene.translation || new THREE.Vector3(0, 0, 0));
    return translation;
}
// ———————————————————————— LIVE HOVER + PERFECT POSITION (NO OVERRIDE) ————————————————————————
let hoverInterval = null;

function startLiveAnnotationHover() {
    const viewer = annotationTool.viewer;

    // Clear any old interval
    if (hoverInterval) clearInterval(hoverInterval);

    hoverInterval = setInterval(() => {
        if (!annotationTool.enabled) {
            showStatus("");
            return;
        }

        const viewer = annotationTool.viewer;
        let hoverPoint = null;

        // Try to get hover point from Potree's input handler
        if (viewer.inputHandler && typeof viewer.inputHandler.getMousePointCloudIntersection === 'function') {
            const hit = viewer.inputHandler.getMousePointCloudIntersection();
            if (hit) {
                // hit.location is the Vector3 position, hit.point is the point object
                hoverPoint = { position: hit.location || (hit.point && hit.point.position ? hit.point.position : hit.point) };
            }
        }

        if (hoverPoint && hoverPoint.position) {
            // Ensure we have a valid Vector3 with a clone method
            const pos = ensureVector3(hoverPoint.position);
            
            // POTREE INTERNAL COORDINATES
            annotationTool.currentPosition = pos.clone();

            // DISPLAY COORDINATES (WORLD)
            const translation = (viewer.scene.getSceneTranslation && typeof viewer.scene.getSceneTranslation === 'function') 
                ? viewer.scene.getSceneTranslation() 
                : (viewer.scene.scene.translation || new THREE.Vector3(0, 0, 0));
            const worldPos = pos.clone().add(translation);
            showStatus(`X: ${worldPos.x.toFixed(3)}  Y: ${worldPos.y.toFixed(3)}  Z: ${worldPos.z.toFixed(3)}`);
        } else {
            showStatus("Hover over point cloud");
        }
    }, 50); // 20 FPS — smooth & fast
}

// SAFEGUARD – ensure position is always a valid Vector3
function ensureVector3(pos) {
    if (!pos) return new THREE.Vector3(0, 0, 0);
    
    // Case 1: Object with x, y, z properties (includes Vector3)
    if (pos.x !== undefined && pos.y !== undefined && pos.z !== undefined) {
        return new THREE.Vector3(Number(pos.x), Number(pos.y), Number(pos.z));
    }
    
    // Case 2: Object with a position property (common in Potree hits)
    if (pos.position) {
        return ensureVector3(pos.position);
    }
    
    // Case 3: Array [x, y, z]
    if (Array.isArray(pos) && pos.length >= 3) {
        return new THREE.Vector3(Number(pos[0]), Number(pos[1]), Number(pos[2]));
    }
    
    console.warn("ensureVector3: Could not determine position format, returning zero vector", pos);
    return new THREE.Vector3(0, 0, 0);
}

function createAnnotationButton() {
    const btn = document.createElement("div");
    btn.id = "annotation-floating-button";
    // Custom SVG to match the requested pin design exactly
    btn.innerHTML = `
        <svg viewBox="0 0 384 512" width="26" height="26" style="display: block;">
            <path fill="currentColor" d="M172.268 501.67C26.97 291.031 0 269.413 0 192 0 85.961 85.961 0 192 0s192 85.961 192 192c0 77.413-26.97 99.031-172.268 309.67-9.535 13.774-29.93 13.773-39.464 0zM192 272c44.183 0 80-35.817 80-80s-35.817-80-80-80-80 35.817-80 80 35.817 80 80 80z"/>
        </svg>
    `;
    btn.title = "Toggle Annotation Mode";
    Object.assign(btn.style, {
        position: "fixed",
        top: "15px",
        right: "15px",
        width: "50px",
        height: "50px",
        backgroundColor: "white",
        color: "black",
        borderRadius: "50%",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        fontSize: "24px",
        cursor: "pointer",
        zIndex: 10000,
        boxShadow: "0 4px 15px rgba(0,0,0,0.4)",
        transition: "all 0.3s cubic-bezier(0.175, 0.885, 0.32, 1.275)",
        border: "2px solid rgba(0,0,0,0.1)"
    });
    
    // Add hover effect
    btn.onmouseover = () => {
        if (!annotationTool.enabled) {
            btn.style.transform = "scale(1.1)";
            btn.style.boxShadow = "0 6px 20px rgba(0,0,0,0.5)";
        }
    };
    btn.onmouseout = () => {
        btn.style.transform = "scale(1)";
        btn.style.boxShadow = "0 4px 15px rgba(0,0,0,0.4)";
    };
    
    btn.onclick = toggleAnnotationMode;
    document.body.appendChild(btn);
    annotationTool.button = btn;
}

function toggleAnnotationMode() {
    annotationTool.enabled = !annotationTool.enabled;
    
    if (annotationTool.button) {
        if (annotationTool.enabled) {
            annotationTool.button.style.backgroundColor = "#28a745"; // Success green
            annotationTool.button.style.color = "white";
            annotationTool.button.style.transform = "scale(1.1)";
        } else {
            annotationTool.button.style.backgroundColor = "white";
            annotationTool.button.style.color = "black";
            annotationTool.button.style.transform = "scale(1)";
        }
    }
    
    annotationTool.viewer.renderer.domElement.style.cursor = annotationTool.enabled ? "crosshair" : "default";
    // THIS IS THE KEY LINE
    document.body.classList.toggle("annotation-mode-active", annotationTool.enabled);
    showStatus(annotationTool.enabled ? "Annotation mode ON – click to add" : "Annotation mode OFF");
    
    // Refresh all annotation pin colors
    if (annotationTool.viewer && annotationTool.viewer.scene.annotations) {
        annotationTool.viewer.scene.annotations.traverse(node => {
            if (node.isAnnotation || node instanceof Potree.Annotation) {
                setAnnotationColor(node);
            }
        });
    }

    // Start/stop hover tracking
    if (annotationTool.enabled) {
        startLiveAnnotationHover();
    } else {
        if (hoverInterval) {
            clearInterval(hoverInterval);
            hoverInterval = null;
        }
        showStatus("");
    }
}


// ———————————————————————— MODAL ————————————————————————
function createAnnotationModal() {
    // Check if Bootstrap is available
    const hasBootstrap = typeof bootstrap !== 'undefined';
    
    document.body.insertAdjacentHTML("beforeend", `
        <div class="modal fade" id="globalAnnotationModal" tabindex="-1">
            <div class="modal-dialog modal-lg modal-dialog-centered">
                <div class="modal-content bg-dark text-light">
                    <div class="modal-header border-secondary">
                        <h5 class="modal-title">Add Annotation</h5>
                        <button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal"></button>
                    </div>
                    <div class="modal-body">
                        <div class="mb-3"><label class="form-label">Title *</label><input type="text" id="annTitle" class="form-control bg-secondary text-light border-0"></div>
                        <div class="mb-3"><label class="form-label">Type *</label>
                            <select id="annType" class="form-select bg-secondary text-light">
                                <option value="text">Text Note</option>
                                <option value="image">Image</option>
                                <option value="video">Video (URL)</option>
                            </select>
                        </div>
                        <div id="textFields"><label class="form-label">Description</label><textarea id="annDesc" class="form-control bg-secondary text-light" rows="6"></textarea></div>
                        <div id="imageFields" style="display:none"><label class="form-label">Upload Image</label><input type="file" id="annImage" accept="image/*" class="form-control"><div id="imagePreview" class="mt-3 text-center"></div></div>
                        <div id="videoFields" style="display:none"><label class="form-label">Video URL</label><input type="url" id="annVideoUrl" class="form-control"></div>
                    </div>
                    <div class="modal-footer border-secondary">
                        <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Cancel</button>
                        <button type="button" class="btn btn-danger" id="annDelete" style="display:none">Delete</button>
                        <button type="button" class="btn btn-success" id="annSave">Save</button>
                    </div>
                </div>
            </div>
        </div>
    `);

    if (hasBootstrap) {
        annotationTool.modal = new bootstrap.Modal(document.getElementById("globalAnnotationModal"));
    } else {
        // Fallback: Simple show/hide if Bootstrap not available
        annotationTool.modal = {
            _isShown: false,
            show: function() {
                document.getElementById("globalAnnotationModal").style.display = "block";
                this._isShown = true;
            },
            hide: function() {
                document.getElementById("globalAnnotationModal").style.display = "none";
                this._isShown = false;
            }
        };
    }

    document.getElementById("annType").addEventListener("change", updateModalFields);
    document.getElementById("annSave").addEventListener("click", saveAnnotation);
    document.getElementById("annDelete").addEventListener("click", deleteAnnotation);
    document.getElementById("annImage").addEventListener("change", previewImage);
    
    // Close button handler
    document.querySelector("#globalAnnotationModal .btn-close").addEventListener("click", () => {
        annotationTool.modal.hide();
    });
}

function previewImage(e) {
    const file = e.target.files[0];
    const preview = document.getElementById("imagePreview");
    if (file) {
        const reader = new FileReader();
        reader.onload = (ev) => {
            preview.innerHTML = `<img src="${ev.target.result}" class="img-fluid rounded shadow" style="max-height:300px">`;
        };
        reader.readAsDataURL(file);
    } else {
        preview.innerHTML = "";
    }
}

function updateModalFields() {
    const type = document.getElementById("annType").value;
    document.getElementById("textFields").style.display = type === "text" ? "block" : "none";
    document.getElementById("imageFields").style.display = type === "image" ? "block" : "none";
    document.getElementById("videoFields").style.display = type === "video" ? "block" : "none";
}

function disableDefaultAnnotation() {
    const style = document.createElement('style');
    style.textContent = `
    /* Hide the Annotation tool button completely (icon + tooltip) */
    #potree_toolbar button.tool-button:has(img[src*="annotation.svg"]),
    img.button-icon[src*="annotation.svg"],
    img.button-icon[title="Annotation"] {
        display: none !important;
    }
`;
    document.head.appendChild(style);
}

function bindClickEvents() {
    annotationTool.viewer.renderer.domElement.addEventListener("click", onCanvasClick);
}

function onCanvasClick(event) {
    if (annotationTool.modal && annotationTool.modal._isShown) return;
    if (!annotationTool.enabled) return;

    // Only handle left clicks
    if (event.button !== 0) return;

    event.preventDefault();
    event.stopPropagation();

    const viewer = annotationTool.viewer;
    
    // Try Potree's optimized picking first
    let hit = null;
    if (viewer.inputHandler && typeof viewer.inputHandler.getMousePointCloudIntersection === 'function') {
        const mouse = {
            x: ((event.clientX - viewer.renderer.domElement.offsetLeft) / viewer.renderer.domElement.clientWidth) * 2 - 1,
            y: -((event.clientY - viewer.renderer.domElement.offsetTop) / viewer.renderer.domElement.clientHeight) * 2 + 1
        };
        
        // Some Potree versions expect a mouse object, some expect the event
        hit = viewer.inputHandler.getMousePointCloudIntersection(event);
    }

    // Fallback: Manual intersection (same as Utils.getMousePointCloudIntersection)
    if (!hit) {
        const camera = viewer.scene.getActiveCamera();
        const domElement = viewer.renderer.domElement;
        const rect = domElement.getBoundingClientRect();
        const mouse = new THREE.Vector2(
            ((event.clientX - rect.left) / rect.width) * 2 - 1,
            -((event.clientY - rect.top) / rect.height) * 2 + 1
        );

        const raycaster = new THREE.Raycaster();
        raycaster.setFromCamera(mouse, camera);

        for (const pc of viewer.scene.pointclouds) {
            if (!pc.visible) continue;
            const intersects = raycaster.intersectObject(pc, true);
            if (intersects.length > 0) {
                hit = intersects[0];
                break;
            }
        }
    }

    if (hit) {
        const position = ensureVector3(hit.location || hit.point);
        annotationTool.currentPosition = position.clone();
        openAddModal(position);
        showStatus(`Captured: X: ${position.x.toFixed(3)} Y: ${position.y.toFixed(3)} Z: ${position.z.toFixed(3)}`);
    } else {
        showStatus("No point found — zoom in closer");
    }
}

function openAddModal(position) {
    annotationTool.isEdit = false;
    annotationTool.currentPosition = position;

    // ——— FULL MODAL RESET ———
    document.getElementById("annTitle").value = "";

    // Reset type to default
    const typeSelect = document.getElementById("annType");
    typeSelect.value = "text";
    typeSelect.disabled = false;  // Re-enable in case it was disabled during edit

    // Clear all content fields
    document.getElementById("annDesc").value = "";
    document.getElementById("annVideoUrl").value = "";
    
    // Clear image upload + preview
    const imageInput = document.getElementById("annImage");
    imageInput.value = "";  // This clears the file input
    document.getElementById("imagePreview").innerHTML = "";

    // Hide delete button (only for edit mode)
    document.getElementById("annDelete").style.display = "none";

    // Update field visibility
    updateModalFields();

    // Finally show modal
    annotationTool.modal.show();
}

function editAnnotation(e, dbId) {
    e.stopPropagation();
    e.preventDefault();
    e.stopImmediatePropagation?.();
    const ann = annotationTool.viewer.scene.annotations.children.find(a => a.dbId == dbId);
    if (ann) openEditModal(ann);
}

// ———————————————————————— OPEN EDIT MODAL (FULLY POPULATED) ————————————————————————
function openEditModal(ann) {
    // Removed !annotationTool.enabled check to allow editing from sidebar list
    annotationTool.isEdit = true;
    annotationTool.currentAnnotation = ann;

    const type = ann.annotationType || "text";
    const cleanTitle = (ann.title || "Untitled")
        .replace(/^(Text|Image|Video)\s*/, "")
        .replace(/<[^>]*>/g, "")
        .trim();

    $("#annTitle").val(cleanTitle);
    $("#annType").val(type).prop("disabled", true);  // Can't change type after creation
    $("#imagePreview").empty();

    updateModalFields();

    // Populate content
    if (type === "text") $("#annDesc").val(ann.rawContent || "");
    if (type === "video") $("#annVideoUrl").val(ann.rawContent || "");
    if (type === "image") {
        $("#imagePreview").html(
            `<img src="${ann.rawContent}" class="img-fluid rounded shadow" style="max-height:300px">`
        );
    }

    $("#annDelete").show();
    annotationTool.modal.show();
}

function saveAnnotation() {
    const title = document.getElementById("annTitle").value.trim();
    if (!title) return alert("Title is required!");

    const type = document.getElementById("annType").value;
    const fileInput = document.getElementById("annImage");
    const file = fileInput.files[0];

    if (type === "image" && !annotationTool.isEdit && !file) {
        return alert("Please select an image!");
    }

    // LOCAL MODE: No backend calls
    const mockId = annotationTool.isEdit ? annotationTool.currentAnnotation.dbId : "local_" + Date.now();
    
    // For images, we use a local preview URL if a new file is uploaded
    let finalUrl = "";
    if (type === "text") {
        finalUrl = document.getElementById("annDesc").value;
    } else if (type === "video") {
        finalUrl = document.getElementById("annVideoUrl").value.trim();
        if (!finalUrl) return alert("Video URL required");
    } else if (type === "image") {
        if (file) {
            finalUrl = URL.createObjectURL(file); // Temporary local URL
        } else if (annotationTool.isEdit) {
            finalUrl = annotationTool.currentAnnotation.rawContent;
        }
    }

    if (!annotationTool.isEdit) {
        let ann = new Potree.Annotation({
            position: ensureVector3(annotationTool.currentPosition),
            title: title, // Start with plain title
            description: "loading...",  // temporary
            visible: true,
            showTitle: true,
            stickyDescription: true,
            titleIsHtml: true // Set it in constructor
        });
        
        // Now set the HTML title
        ann.title = generateAnnotationTitle({ annotationType: type, title: title, dbId: mockId });
        ann.dbId = mockId;
        ann.annotationType = type;
        ann.rawContent = finalUrl;
        ann.titleIsHtml = true; // Ensure it's set again

        annotationTool.viewer.scene.annotations.add(ann);
        setAnnotationColor(ann);

        setTimeout(() => {
            ann.description = generateDescriptionHTML(type, finalUrl, title);
        }, 100);

    } else {
        const ann = annotationTool.currentAnnotation;
        ann.title = generateAnnotationTitle({ annotationType: type, title: title, dbId: mockId });
        ann.rawContent = finalUrl;
        ann.description = generateDescriptionHTML(type, finalUrl, title);
    }

    if (annotationTool.enabled) {
        // Edit buttons removed as requested
    }
    annotationTool.modal.hide();
    showStatus("Saved locally!");
}

function deleteAnnotation() {
    if (!confirm("Delete permanently?")) return;
    const ann = annotationTool.currentAnnotation;
    if (!ann) return;

    // LOCAL MODE: Just remove from scene
    annotationTool.viewer.scene.annotations.remove(ann);
    // Potree annotation group doesn't have a direct removeAnnotation method usually, 
    // but annotations is a THREE.Group or similar.
    
    // Try Potree specific removal if available
    if (annotationTool.viewer.scene.removeAnnotation) {
        annotationTool.viewer.scene.removeAnnotation(ann);
    }

    if (ann.dispose) ann.dispose();
    
    // Update Sidebar/JSTree if it exists
    try {
        if ($("#jstree_scene").length > 0 && $("#jstree_scene").jstree) {
            let annotationsRoot = $("#jstree_scene").jstree().get_json("annotations");
            if (annotationsRoot && annotationsRoot.children) {
                let jsonNode = annotationsRoot.children.find(child => child.data && child.data.uuid === ann.uuid);
                if (jsonNode) {
                    const tree = $("#jstree_scene").jstree(true);
                    tree.delete_node(jsonNode.id);
                }
            }
        }
    } catch (e) {
        console.warn("Could not update sidebar tree:", e);
    }

    annotationTool.modal.hide();
    showStatus("Deleted locally!");
}

function setAnnotationColor(ann) {
    if (ann.marker?.material) {
        // Use type-specific color regardless of whether annotation mode is active
        const color = annotationTool.colorMap[ann.annotationType] || 0xffffff;
        ann.marker.material.color.setHex(color);
    }
}

// ———————————————————————— WHEN CREATING OR LOADING ANNOTATIONS ————————————————————————
function createAnnotationFromData(d) {
    let type = (d.Type || "text").toLowerCase();
    let ann = new Potree.Annotation({
        position: ensureVector3([d.PositionX,d.PositionY,d.PositionZ]),
        title: generateAnnotationTitle({ annotationType: type, title: d.Title, dbId: d.Id }),
        description: generateDescriptionHTML(type, d.Content || "", d.Title),
        visible: true,
        stickyDescription: true
    });

    ann.dbId = d.Id;
    ann.annotationType = type;
    ann.rawContent = d.Content || "";

    // Critical: Allow HTML in title
    ann.titleIsHtml = true;

    annotationTool.viewer.scene.annotations.add(ann);
    setAnnotationColor(ann);
}

function generateDescriptionHTML(type, content, title = "") {
    if (type === "text") return content || "<p>No content</p>";
    if (type === "image") return `<div class="text-center"><img onclick="elementFullscreen(this)" title="Toggle Fullscreen" src="${content}" class="img-fluid rounded shadow" style="cursor:pointer;max-height:500px"></div>`;
    if (type === "video") {
        // Check if createVideoCard function exists
        if (typeof createVideoCard === 'function') {
            return createVideoCard(content, undefined, title || "Video");
        } else if (typeof window.createVideoCard === 'function') {
            return window.createVideoCard(content, undefined, title || "Video");
        } else {
            // Fallback: Simple video embed
            return `<div class="text-center">
                <video controls style="max-width:100%;max-height:500px">
                    <source src="${content}" type="video/mp4">
                    Your browser does not support the video tag.
                </video>
                <div class="mt-2"><a href="${content}" target="_blank" class="btn btn-sm btn-outline-light">Open Video in New Tab</a></div>
            </div>`;
        }
    }
    return "";
}

function generateAnnotationTitle(ann) {
    const type = ann.annotationType || "text";
    const cleanTitle = (ann.title || "Untitled")
        .replace(/^(Text|Image|Video)\s*/, "")
        .replace(/<[^>]*>/g, "")
        .trim();
    const annStyle = "pointer-events: auto !important; margin-left: 10px; padding: 4px 9px; background: #0066cc; color: white; font-size: 11px; font-weight: bold; border-radius: 5px; cursor: pointer; user-select: none;";
    
    // Return a clean single-line HTML string (removed edit button as requested)
    return `<span class="ann-title-text">${annotationTool.iconMap[type]} ${cleanTitle}</span>`;
}

function loadAnnotationsFromServer() {
    console.log("Local mode: Skipping server load.");
}

// Export for use in other files
window.initAnnotationTool = initAnnotationTool;
window.toggleAnnotationMode = toggleAnnotationMode;
window.loadAnnotationsFromServer = loadAnnotationsFromServer;
window.annotationTool = annotationTool;
window.editAnnotation = editAnnotation;

if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        initAnnotationTool,
        toggleAnnotationMode,
        loadAnnotationsFromServer,
        annotationTool
    };
}




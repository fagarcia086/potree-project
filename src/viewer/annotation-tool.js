
// annotation-tool.js
// Full-featured Potree annotation tool with Text/Image/Video + MVC backend + your createVideoCard()

// ================================================================
// GLOBAL POTREE ANNOTATION TOOL – PURE FUNCTIONS (NO CLASS)
// Works even if createVideoCard() is defined later
// ================================================================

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
    apiBaseUrl: "/ThreeDViewers"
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
function initAnnotationTool(viewer,viewerId,userCanEdit) {
    annotationTool.viewer = viewer;
    annotationTool.viewerId = viewerId;
    if (userCanEdit) {
        createAnnotationButton();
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
    return annotationTool.viewer.scene.scene.translation || 
           annotationTool.viewer.scene.getSceneTranslation() || 
           new THREE.Vector3(0, 0, 0);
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

        // This is the REAL hover point used by the Measure tool tooltip
        const hoverPoint = viewer.measure?.hoverPoint || viewer.measure?.lastHoverPoint;

        if (hoverPoint && hoverPoint.position) {
            // EXACT SAME POSITION AS MEASURE TOOL TOOLTIP
            const worldPos = hoverPoint.position.clone().add(viewer.scene.getSceneTranslation());

            annotationTool.currentPosition = worldPos.clone();

            showStatus(`X: ${worldPos.x.toFixed(3)}  Y: ${worldPos.y.toFixed(3)}  Z: ${worldPos.z.toFixed(3)}`);
        } else {
            showStatus("Hover over point cloud");
        }
    }, 50); // 20 FPS — smooth & fast
}

// SAFEGUARD – ensure position is always a valid Vector3
function ensureVector3(pos) {
    if (!pos) return new THREE.Vector3(0, 0, 0);
    if (Array.isArray(pos)) return new THREE.Vector3().fromArray(pos);
    if (pos.isVector3) return pos.clone();
    return new THREE.Vector3(0, 0, 0);
}

function createAnnotationButton() {
    const btn = document.createElement("button");
    btn.textContent = "Annotation Mode";
    btn.className = "btn btn-primary btn-sm shadow";
    Object.assign(btn.style, {
        position: "fixed", top: "15px", right: "15px", zIndex: 10000, padding: "8px 15px"
    });
    btn.onclick = toggleAnnotationMode;
    document.body.appendChild(btn);
    annotationTool.button = btn;
}

function toggleAnnotationMode() {
    annotationTool.enabled = !annotationTool.enabled;
    annotationTool.button.classList.toggle("btn-success", annotationTool.enabled);
    annotationTool.button.classList.toggle("btn-primary", !annotationTool.enabled);
    annotationTool.viewer.renderer.domElement.style.cursor = annotationTool.enabled ? "crosshair" : "default";
    // THIS IS THE KEY LINE
    document.body.classList.toggle("annotation-mode-active", annotationTool.enabled);
    $(".ann-edit-btn").toggle();
    showStatus(annotationTool.enabled ? "Annotation mode ON – click to add" : "Annotation mode OFF");
    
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

    event.preventDefault();
    event.stopPropagation();

    const viewer = annotationTool.viewer;
    const camera = viewer.scene.getActiveCamera();
    const domElement = viewer.renderer.domElement;

    const rect = domElement.getBoundingClientRect();
    const mouse = new THREE.Vector2(
        ((event.clientX - rect.left) / rect.width) * 2 - 1,
        -((event.clientY - rect.top) / rect.height) * 2 + 1
    );

    // Fallback: Manual intersection (same as Utils.getMousePointCloudIntersection)
    const raycaster = new THREE.Raycaster();
    raycaster.setFromCamera(mouse, camera);

    let hit = null;
    for (const pc of viewer.scene.pointclouds) {
        if (!pc.visible) continue;
        const intersects = raycaster.intersectObject(pc, true);
        if (intersects.length > 0) {
            hit = intersects[0];
            break;
        }
    }

    if (hit) {
        const position = hit.point.clone();
        annotationTool.currentPosition = position;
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
    if (!annotationTool.enabled) return;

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

    const formData = new FormData();
    formData.append("Title", title);
    formData.append("Type", type);
    formData.append("ThreeDViewerId", annotationTool.viewerId);

    if (type === "text") {
        formData.append("Content", document.getElementById("annDesc").value);
    } else if (type === "video") {
        const url = document.getElementById("annVideoUrl").value.trim();
        if (!url) return alert("Video URL required");
        formData.append("Content", url);
    } else if (type === "image") {
        if (file) formData.append("file", file);
        if (annotationTool.isEdit) formData.append("Content", annotationTool.currentAnnotation.rawContent);
    }

    if (!annotationTool.isEdit) {
        formData.append("PositionX", annotationTool.currentPosition.x);
        formData.append("PositionY", annotationTool.currentPosition.y);
        formData.append("PositionZ", annotationTool.currentPosition.z);
    } else {
        formData.append("Id", annotationTool.currentAnnotation.dbId);
        formData.append("PositionX", annotationTool.currentAnnotation.position.x);
        formData.append("PositionY", annotationTool.currentAnnotation.position.y);
        formData.append("PositionZ", annotationTool.currentAnnotation.position.z);
    }

    fetch(annotationTool.apiBaseUrl + (annotationTool.isEdit ? "/UpdateAnnotation" : "/CreateAnnotation"), {
        method: "POST",
        body: formData
    })
    .then(r => r.json())
    .then(resp => {
        if (!resp.success) throw new Error(resp.message || "Save failed");

        const finalUrl = type === "image" ? resp.url : 
                        (type === "video" ? document.getElementById("annVideoUrl").value : 
                         document.getElementById("annDesc").value);

        if (!annotationTool.isEdit) {
            let ann = new Potree.Annotation({
                position: ensureVector3(annotationTool.currentPosition),
                title: generateAnnotationTitle({ annotationType: type, title: title, dbId: resp.id }),
                description: "loading...",  // temporary
                visible: true,
                showTitle: true,
                stickyDescription: true
                
            });
            ann.dbId = resp.id;
            ann.annotationType = type;
            ann.rawContent = finalUrl;

            // Add first
            annotationTool.viewer.scene.annotations.add(ann);
            setAnnotationColor(ann);

            // Then force description update after render
            setTimeout(() => {
                ann.description = generateDescriptionHTML(type, finalUrl, title);
            }, 100);

        } else {
            annotationTool.currentAnnotation.title = generateAnnotationTitle({ annotationType: type, title: title, dbId: resp.id });
            annotationTool.currentAnnotation.rawContent = finalUrl;
            annotationTool.currentAnnotation.description = generateDescriptionHTML(type, finalUrl, title);
        }

        if (annotationTool.enabled) {
            $(".ann-edit-btn").show()
        }
        annotationTool.modal.hide();
        showStatus("Saved successfully!");
    })
    .catch(err => alert("Error: " + err.message));
}

function deleteAnnotation() {
    if (!confirm("Delete permanently?")) return;
    var currentdbId = annotationTool.currentAnnotation.dbId;
    const ann = annotationTool.currentAnnotation;
    if (!ann || !ann.dbId) return;
    fetch(annotationTool.apiBaseUrl + "/DeleteAnnotation", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ annotationId: annotationTool.currentAnnotation.dbId })
    })
    .then(r => r.json())
    .then(resp => {
        if (resp.success) {
            annotationTool.viewer.scene.removeAnnotation(ann);
            ann.dispose();
            
            let annotationsRoot = $("#jstree_scene").jstree().get_json("annotations");
            let jsonNode = annotationsRoot.children.find(child => child.data.uuid === ann.uuid);
            if (jsonNode) {
                const tree = $("#jstree_scene").jstree(true);
                tree.delete_node(jsonNode.id);
            }
            $(".ann-edit-btn").show();
            annotationTool.modal.hide();
        }
    });
}

function setAnnotationColor(ann) {
    if (ann.marker?.material) {
        ann.marker.material.color.setHex(annotationTool.colorMap[ann.annotationType] || 0xffffff);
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
        } else {
            // Fallback: Simple video embed
            return `<div class="text-center"><video controls style="max-width:100%;max-height:500px"><source src="${content}" type="video/mp4"></video></div>`;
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
    let annStyle = "";
    if (!annotationTool.enabled) {
        annStyle = "display:none; pointer-events: auto !important; margin-left: 10px; padding: 4px 9px; background: #0066cc; color: white; font-size: 11px; font-weight: bold; border-radius: 5px; cursor: pointer; user-select: none;";
    }
    else {
        annStyle = "pointer-events: auto !important; margin-left: 10px; padding: 4px 9px; background: #0066cc; color: white; font-size: 11px; font-weight: bold; border-radius: 5px; cursor: pointer; user-select: none;";
    }
    return `
        <span class="ann-title-text">${annotationTool.iconMap[type]} ${cleanTitle}</span>
        <span 
            class="ann-edit-btn" 
            data-ann-id="${ann.dbId || ''}" 
            title="Edit annotation"
            onclick="editAnnotation(event,'${ann.dbId}')"
            style="${annStyle}">
            <i class="fa-solid fa-pen-to-square"></i>
        </span>
    `;
}

function loadAnnotationsFromServer() {
    fetch(annotationTool.apiBaseUrl + "/GetAnnotations?viewerId=" + annotationTool.viewerId)
        .then(r => r.json())
        .then(data => {
            data.forEach(d => {
                let type = (d.Type || "text").toLowerCase();
                let ann = new Potree.Annotation({
                    position: ensureVector3([d.PositionX,d.PositionY,d.PositionZ]),
                    title: generateAnnotationTitle({ annotationType: type, title: d.Title, dbId: d.Id }),
                    visible: true,
                    stickyDescription: true
                    
                });
                ann.description = generateDescriptionHTML(type, d.Content, d.Title);
                ann.dbId = d.Id;
                ann.annotationType = type;
                ann.rawContent = d.Content;
                annotationTool.viewer.scene.annotations.add(ann);
                setAnnotationColor(ann);
            });
        })
        .catch(err => {
            console.warn("Could not load annotations from server:", err);
        });
}

// Export for use in other files
if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        initAnnotationTool,
        loadAnnotationsFromServer,
        annotationTool
    };
}

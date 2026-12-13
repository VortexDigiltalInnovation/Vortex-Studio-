/* v40.1: escape per testo (AI, nodi, domande) inserito via innerHTML */
function vsEscHtml(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
/* Vortex Study v25 — modulo: Mappa concettuale, stato applicazione e preset di studio */
// PWA: registrazione del service worker e installazione sono in shell (VSInstall)

    /**
     * ============================================================================
     * 2. STATO APPLICAZIONE E PRESET DI STUDIO
     * ============================================================================
     */
    const PALETTE = [
      { border: '#4f46e5', bg: '#eef2ff', text: '#1e1b4b' }, // Indaco
      { border: '#0ea5e9', bg: '#f0f9ff', text: '#0c4a6e' }, // Azzurro
      { border: '#10b981', bg: '#ecfdf5', text: '#064e3b' }, // Smeraldo
      { border: '#f59e0b', bg: '#fffbeb', text: '#78350f' }, // Ambra
      { border: '#ec4899', bg: '#fdf2f8', text: '#831843' }, // Rosa
      { border: '#8b5cf6', bg: '#f5f3ff', text: '#4c1d95' }  // Viola
    ];

    const PRESETS = {
      fotosintesi: {
        title: "La Fotosintesi Clorofilliana",
        layoutMode: "tree",
        nodes: [
          { id: "n1", parentId: null, text: "La Fotosintesi Clorofilliana", relation: "", colorIdx: 0, x: 0, y: 0 },
          { id: "n2", parentId: "n1", text: "Cos'è e dove avviene", relation: "definizione", colorIdx: 2, x: 0, y: 0 },
          { id: "n3", parentId: "n1", text: "Elementi Necessari", relation: "richiede", colorIdx: 1, x: 0, y: 0 },
          { id: "n4", parentId: "n1", text: "Due Fasi Principali", relation: "si divide in", colorIdx: 3, x: 0, y: 0 },
          { id: "n5", parentId: "n1", text: "Prodotti Finali", relation: "genera", colorIdx: 4, x: 0, y: 0 },
          { id: "n6", parentId: "n2", text: "Cloroplasti nelle foglie (Clorofilla)", relation: "sede", colorIdx: 2, x: 0, y: 0 },
          { id: "n7", parentId: "n3", text: "Luce Solare + Acqua (H₂O) + CO₂", relation: "reagenti", colorIdx: 1, x: 0, y: 0 },
          { id: "n8", parentId: "n4", text: "Fase Luminosa (cattura energia)", relation: "1ª fase", colorIdx: 3, x: 0, y: 0 },
          { id: "n9", parentId: "n4", text: "Ciclo di Calvin / Fase Oscura", relation: "2ª fase", colorIdx: 3, x: 0, y: 0 },
          { id: "n10", parentId: "n5", text: "Glucosio (nutrimento) e Ossigeno (O₂)", relation: "risultato", colorIdx: 4, x: 0, y: 0 }
        ]
      },
      rivoluzione: {
        title: "La Rivoluzione Francese (1789)",
        layoutMode: "tree",
        nodes: [
          { id: "r1", parentId: null, text: "La Rivoluzione Francese (1789)", relation: "", colorIdx: 0, x: 0, y: 0 },
          { id: "r2", parentId: "r1", text: "Cause Principali", relation: "scoppia per", colorIdx: 4, x: 0, y: 0 },
          { id: "r3", parentId: "r1", text: "Eventi Chiave 1789", relation: "tappe", colorIdx: 3, x: 0, y: 0 },
          { id: "r4", parentId: "r1", text: "Conseguenze Storiche", relation: "porta a", colorIdx: 2, x: 0, y: 0 },
          { id: "r5", parentId: "r2", text: "Crisi finanziaria e carestie", relation: "economia", colorIdx: 4, x: 0, y: 0 },
          { id: "r6", parentId: "r2", text: "Disuguaglianze dei Tre Stati", relation: "società", colorIdx: 4, x: 0, y: 0 },
          { id: "r7", parentId: "r3", text: "Presa della Bastiglia (14 Luglio)", relation: "simbolo", colorIdx: 3, x: 0, y: 0 },
          { id: "r8", parentId: "r3", text: "Dichiarazione Diritti dell'Uomo", relation: "documento", colorIdx: 3, x: 0, y: 0 },
          { id: "r9", parentId: "r4", text: "Fine dell'Assolutismo e nascita Repubblica", relation: "svolta", colorIdx: 2, x: 0, y: 0 }
        ]
      },
      sistema_solare: {
        title: "Il Sistema Solare",
        layoutMode: "radial",
        nodes: [
          { id: "s1", parentId: null, text: "Il Sistema Solare", relation: "", colorIdx: 3, x: 0, y: 0 },
          { id: "s2", parentId: "s1", text: "Il Sole (Stella centrale)", relation: "centro", colorIdx: 3, x: 0, y: 0 },
          { id: "s3", parentId: "s1", text: "Pianeti Rocciosi (Interni)", relation: "4 pianeti", colorIdx: 1, x: 0, y: 0 },
          { id: "s4", parentId: "s1", text: "Giganti Gassosi (Esterni)", relation: "4 pianeti", colorIdx: 5, x: 0, y: 0 },
          { id: "s5", parentId: "s1", text: "Corpi Minori", relation: "include", colorIdx: 2, x: 0, y: 0 },
          { id: "s6", parentId: "s3", text: "Mercurio, Venere, Terra, Marte", relation: "sono", colorIdx: 1, x: 0, y: 0 },
          { id: "s7", parentId: "s4", text: "Giove, Saturno, Urano, Nettuno", relation: "sono", colorIdx: 5, x: 0, y: 0 },
          { id: "s8", parentId: "s5", text: "Asteroidi, Comete e Pianeti Nani", relation: "esempi", colorIdx: 2, x: 0, y: 0 }
        ]
      }
    };

    const STORAGE_KEY = 'algormind_map_state_v1';
    const API_KEY_STORAGE = 'algormind_gemini_key';

    let state = {
      title: "La Fotosintesi Clorofilliana",
      layoutMode: "tree",
      nodes: [],
      selectedNodeId: null,
      flashcardMode: false,
      revealedIds: new Set(),
      view: "map", // 'map' | 'outline'
      camera: { x: 0, y: 0, scale: 1 },
      tutor: {
        isOpen: false,
        isPlaying: false,
        voiceEnabled: true,
        speed: 1,
        steps: [],
        currentStepIdx: -1,
        explanationsCache: new Map()
      }
    };

    /**
     * ============================================================================
     * 3. UTILITÀ & PERSISTENZA
     * ============================================================================
     */
    function uid() {
      return 'n_' + Math.random().toString(36).substring(2, 9);
    }

    function showToast(msg) {
      const container = document.getElementById('toast-container');
      const el = document.createElement('div');
      el.className = 'toast';
      el.textContent = msg;
      container.appendChild(el);
      setTimeout(() => {
        el.style.opacity = '0';
        el.style.transition = 'opacity 0.25s';
        setTimeout(() => el.remove(), 260);
      }, 2800);
    }

    // ---- 41.5: «Le mie mappe». Ogni mappa si salva da sola (con un'identità) e si può riaprire, stampare, eliminare.
    //      Prima esisteva UNA sola mappa corrente: ogni nuova mappa da lezione cancellava la precedente.
    const LIB_KEY = 'algormind_maps_v1';
    function libRead() { try { const a = JSON.parse(localStorage.getItem(LIB_KEY) || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } }
    function libWrite(a) { try { localStorage.setItem(LIB_KEY, JSON.stringify(a.slice(0, 40))); return true; } catch (e) { showToast('Memoria piena: elimina qualche mappa salvata'); return false; } }
    let libTimer = 0;
    function saveToLibrary(now) {
      clearTimeout(libTimer);
      const run = () => {
        if (!state.nodes || state.nodes.length < 2 || (state.preset && !state.mapId)) return;
        if (!state.mapId) state.mapId = 'm_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
        const a = libRead(), i = a.findIndex(m => m.id === state.mapId);
        const rec = { id: state.mapId, title: state.title || 'Mappa', lessonId: state.lessonId || null, layoutMode: state.layoutMode, nodes: JSON.parse(JSON.stringify(state.nodes)), at: Date.now() };
        if (i >= 0) a.splice(i, 1);
        a.unshift(rec);
        libWrite(a);
        try { renderLibrary(); } catch(e){window.VSLog&&VSLog.warn('map-core',e)}
        try { window.dispatchEvent(new CustomEvent('am:map-saved', { detail: { id: rec.id, lessonId: rec.lessonId } })); } catch(e){window.VSLog&&VSLog.warn('map-core',e)}
      };
      if (now) run(); else libTimer = setTimeout(run, 500);
    }
    function openSavedMap(id) {
      const m = libRead().find(x => x.id === id); if (!m) return false;
      state.title = m.title; state.layoutMode = m.layoutMode || 'tree'; state.nodes = JSON.parse(JSON.stringify(m.nodes));
      state.mapId = m.id; state.lessonId = m.lessonId || null; state.selectedNodeId = null; state.revealedIds.clear();
      const t = document.getElementById('map-title'); if (t) t.value = state.title;
      centerCamera(); renderAll();
      try { localStorage.setItem(STORAGE_KEY, JSON.stringify({ title: state.title, layoutMode: state.layoutMode, nodes: state.nodes, mapId: state.mapId, lessonId: state.lessonId })); } catch(e){window.VSLog&&VSLog.warn('map-core',e)}
      return true;
    }
    function deleteSavedMap(id) { libWrite(libRead().filter(m => m.id !== id)); renderLibrary(); }
    function renderLibrary() {
      const boxes = document.querySelectorAll('.maps-library'); if (!boxes.length) return;
      const a = libRead();
      const html = !a.length ? '<p class="hint-text" style="margin:0;">Nessuna mappa salvata ancora. Le mappe si salvano da sole mentre le modifichi.</p>' : a.map(m => {
        const d = new Date(m.at || 0), when = isNaN(d) ? '' : d.toLocaleDateString('it-IT', { day: 'numeric', month: 'short' }) + ' ' + d.toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' });
        const cur = m.id === state.mapId;
        return `<div class="map-lib-row${cur ? ' current' : ''}" data-id="${escHtml(m.id)}"><div class="map-lib-info"><b>${escHtml(m.title)}</b><small>${m.nodes.length} riquadri · ${escHtml(when)}${cur ? ' · aperta ora' : ''}</small></div>` +
          `<button type="button" class="btn" data-maplib="open">Apri</button><button type="button" class="btn" data-maplib="print" aria-label="Stampa ${escHtml(m.title)}">Stampa</button><button type="button" class="btn" data-maplib="del" aria-label="Elimina ${escHtml(m.title)}">Elimina</button></div>`;
      }).join('');
      boxes.forEach(b => { b.innerHTML = html; });
      try { document.dispatchEvent(new CustomEvent('vs-maps-changed', { detail: { n: a.length } })); } catch(e){window.VSLog&&VSLog.warn('map-core',e)}
    }
    const escHtml = t => String(t == null ? '' : t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

    function saveState() {
      try {
        const serializable = {
          title: state.title,
          layoutMode: state.layoutMode,
          nodes: state.nodes,
          mapId: state.mapId || null,
          lessonId: state.lessonId || null
        };
        localStorage.setItem(STORAGE_KEY, JSON.stringify(serializable));
        saveToLibrary();
      } catch (e) {
        console.warn('Errore salvataggio localStorage:', e);
      }
    }

    function loadInitialState() {
      try {
        const saved = localStorage.getItem(STORAGE_KEY);
        if (saved) {
          const parsed = JSON.parse(saved);
          if (parsed && Array.isArray(parsed.nodes) && parsed.nodes.length > 0) {
            state.title = parsed.title || "Mappa Concettuale";
            state.layoutMode = parsed.layoutMode || "tree";
            state.nodes = parsed.nodes;
            state.mapId = parsed.mapId || null; state.lessonId = parsed.lessonId || null;
            return;
          }
        }
      } catch(e){window.VSLog&&VSLog.warn('map-core',e)}
      loadPreset('fotosintesi', false);
    }

    function loadPreset(key, notify = true) {
      const preset = PRESETS[key];
      if (!preset) return;
      state.title = preset.title;
      state.layoutMode = preset.layoutMode;
      state.mapId = null; state.lessonId = null; state.preset = true;   // mappa d'esempio: non va in «Le mie mappe» finché non la tocchi
      state.nodes = JSON.parse(JSON.stringify(preset.nodes));
      state.selectedNodeId = null;
      state.revealedIds.clear();
      document.getElementById('map-title').value = state.title;
      applyAutoLayout(state.layoutMode);
      centerCamera();
      renderAll();
      saveState();
      if (notify) showToast(`Caricata mappa: ${preset.title}`);
    }

    /**
     * ============================================================================
     * 4. ALGORITMI DI AUTO-LAYOUT (ALBERO VERTICALE E RADIALE)
     * ============================================================================
     */
    function getNodeDepth(nodeId) {
      let depth = 0;
      let curr = state.nodes.find(n => n.id === nodeId);
      const visited = new Set();
      while (curr && curr.parentId && !visited.has(curr.id)) {
        visited.add(curr.id);
        depth++;
        curr = state.nodes.find(n => n.id === curr.parentId);
      }
      return depth;
    }

    function getChildren(parentId) {
      return state.nodes.filter(n => n.parentId === parentId);
    }

    function applyAutoLayout(mode = state.layoutMode) {
      state.layoutMode = mode;
      const root = state.nodes.find(n => !n.parentId);
      if (!root) return;

      if (mode === 'tree') {
        const H_GAP = 330;
        const V_GAP = 205;

        // Calcolo larghezza sotto-albero (numero di foglie)
        function countLeaves(nodeId) {
          const children = getChildren(nodeId);
          if (children.length === 0) return 1;
          return children.reduce((sum, ch) => sum + countLeaves(ch.id), 0);
        }

        function positionTree(nodeId, centerX, levelY) {
          const node = state.nodes.find(n => n.id === nodeId);
          if (!node) return;
          node.x = centerX;
          node.y = levelY;

          const children = getChildren(nodeId);
          if (children.length === 0) return;

          const totalLeaves = children.reduce((acc, c) => acc + countLeaves(c.id), 0);
          let currentX = centerX - ((totalLeaves - 1) * H_GAP) / 2;

          children.forEach(child => {
            const leaves = countLeaves(child.id);
            const childCenterX = currentX + ((leaves - 1) * H_GAP) / 2;
            positionTree(child.id, childCenterX, levelY + V_GAP);
            currentX += leaves * H_GAP;
          });
        }

        positionTree(root.id, 0, 0);
      } else if (mode === 'radial') {
        root.x = 0;
        root.y = 0;

        function positionRadial(nodeId, startAngle, endAngle, radius) {
          const children = getChildren(nodeId);
          if (children.length === 0) return;

          const step = (endAngle - startAngle) / children.length;
          children.forEach((child, idx) => {
            const midAngle = startAngle + step * (idx + 0.5);
            child.x = Math.cos(midAngle) * radius;
            child.y = Math.sin(midAngle) * radius;
            positionRadial(
              child.id,
              startAngle + step * idx,
              startAngle + step * (idx + 1),
              radius + 280
            );
          });
        }

        positionRadial(root.id, -Math.PI / 2, (3 * Math.PI) / 2, 300);
      }
      saveState();
    }

    /**
     * ============================================================================
     * 5. RENDERING CANVAS INTERATTIVO & SCALETTA SINCRONIZZATA
     * ============================================================================
     */
    const worldLayer = document.getElementById('world-layer');
    const edgesSvg = document.getElementById('edges-svg');
    const edgesLabelsLayer = document.getElementById('edges-labels-layer');
    const nodesLayer = document.getElementById('nodes-layer');
    const canvasContainer = document.getElementById('canvas-container');

    function updateCameraTransform() {
      const { x, y, scale } = state.camera;
      worldLayer.style.transform = `translate(${x}px, ${y}px) scale(${scale})`;
      canvasContainer.style.backgroundPosition = `${x}px ${y}px`;
      canvasContainer.style.backgroundSize = `${24 * scale}px ${24 * scale}px`;
      document.getElementById('zoom-level').textContent = Math.round(scale * 100) + '%';
    }

    function centerCamera() {
      if (state.nodes.length === 0) return;
      const rect = canvasContainer.getBoundingClientRect();
      let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
      state.nodes.forEach(n => {
        minX = Math.min(minX, n.x - 170);
        maxX = Math.max(maxX, n.x + 170);
        minY = Math.min(minY, n.y - 80);
        maxY = Math.max(maxY, n.y + 80);
      });
      const mapW = Math.max(maxX - minX, 300);
      const mapH = Math.max(maxY - minY, 200);
      const scaleX = (rect.width * 0.86) / mapW;
      const scaleY = (rect.height * 0.78) / mapH;
      const small = rect.width < 640;
      const fit = Math.min(scaleX, scaleY);
      const floorS = small ? 0.55 : 0.45;
      const targetScale = Math.min(Math.max(fit, floorS), 1.05);

      let centerX = (minX + maxX) / 2;
      let centerY = (minY + maxY) / 2;
      // Su telefono, se la mappa non entra a una scala leggibile, parte dal nodo centrale e si scorre col dito
      if (small && fit < floorS) { const r = state.nodes[0]; if (r) { centerX = r.x; centerY = r.y + 200; } }

      state.camera.scale = targetScale;
      state.camera.x = rect.width / 2 - centerX * targetScale;
      state.camera.y = rect.height / 2 - centerY * targetScale - 15;
      updateCameraTransform();
    }

    // 41.5: tracciato di un collegamento (usato da renderMap e dal trascinamento veloce)
    function edgePathD(parent, node) {
      if (state.layoutMode === 'tree') {
        const midY = (parent.y + node.y) / 2;
        return `M ${parent.x} ${parent.y} C ${parent.x} ${midY}, ${node.x} ${midY}, ${node.x} ${node.y}`;
      }
      const midX = (parent.x + node.x) / 2;
      return `M ${parent.x} ${parent.y} Q ${midX} ${parent.y}, ${node.x} ${node.y}`;
    }
    // 41.5: durante il trascinamento si aggiorna SOLO il riquadro mosso e i suoi collegamenti (prima si ridisegnava tutta la mappa a ogni movimento del dito)
    function moveNodeLive(node, el) {
      el.style.left = node.x + 'px'; el.style.top = node.y + 'px';
      edgesSvg.querySelectorAll('path').forEach(p => {
        if (p.dataset.to !== node.id && p.dataset.from !== node.id) return;
        const child = p.dataset.to === node.id ? node : state.nodes.find(n => n.id === p.dataset.to);
        const parent = p.dataset.to === node.id ? state.nodes.find(n => n.id === p.dataset.from) : node;
        if (child && parent) p.setAttribute('d', edgePathD(parent, child));
      });
      edgesLabelsLayer.querySelectorAll('.edge-label-pill').forEach(pl => {
        const child = state.nodes.find(n => n.id === pl.dataset.to); if (!child) return;
        const parent = state.nodes.find(n => n.id === child.parentId); if (!parent) return;
        if (child.id !== node.id && parent.id !== node.id) return;
        pl.style.left = ((parent.x + child.x) / 2) + 'px'; pl.style.top = ((parent.y + child.y) / 2) + 'px';
      });
    }

    function renderMap() {
      edgesSvg.innerHTML = '';
      edgesLabelsLayer.innerHTML = '';
      nodesLayer.innerHTML = '';

      const activeTutorNodeId = (state.tutor.isOpen && state.tutor.currentStepIdx >= 0 && state.tutor.steps[state.tutor.currentStepIdx])
        ? state.tutor.steps[state.tutor.currentStepIdx].id
        : null;

      // 1. Disegna collegamenti curvi (Bezier)
      state.nodes.forEach(node => {
        if (!node.parentId) return;
        const parent = state.nodes.find(p => p.id === node.parentId);
        if (!parent) return;

        const color = PALETTE[node.colorIdx % PALETTE.length].border;
        const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');

        path.setAttribute('d', edgePathD(parent, node));
        path.dataset.to = node.id; path.dataset.from = parent.id;
        let edgeClass = 'edge-path';
        if (activeTutorNodeId) {
          edgeClass += (node.id === activeTutorNodeId) ? ' tutor-active' : ' tutor-dimmed';
        }
        path.setAttribute('class', edgeClass);
        path.setAttribute('stroke', color);
        edgesSvg.appendChild(path);

        // Etichetta relazionale sul ramo
        if (node.relation && node.relation.trim() !== '') {
          const pill = document.createElement('div');
          pill.className = 'edge-label-pill';
          pill.textContent = node.relation;
          pill.style.left = ((parent.x + node.x) / 2) + 'px';
          pill.style.top = ((parent.y + node.y) / 2) + 'px';
          pill.dataset.to = node.id;
          pill.title = 'Clicca per modificare etichetta ramo';
          pill.addEventListener('click', (e) => {
            e.stopPropagation();
            openEditModal(node.id, 'relation');
          });
          edgesLabelsLayer.appendChild(pill);
        }
      });

      // 2. Disegna Nodi
      state.nodes.forEach(node => {
        const depth = getNodeDepth(node.id);
        const levelClass = depth === 0 ? 'level-0' : (depth === 1 ? 'level-1' : 'level-2');
        const theme = PALETTE[node.colorIdx % PALETTE.length];

        const el = document.createElement('div');
        el.className = `mind-node ${levelClass}`;
        if (state.selectedNodeId === node.id) el.classList.add('selected');
        if (activeTutorNodeId) {
          if (node.id === activeTutorNodeId) el.classList.add('tutor-active');
          else el.classList.add('tutor-dimmed');
        }

        // Modalità verifica / flashcard (nasconde nodi di livello >= 1 non ancora rivelati)
        const isHiddenFlashcard = state.flashcardMode && depth > 0 && !state.revealedIds.has(node.id);
        if (isHiddenFlashcard) {
          el.classList.add('flashcard-hidden');
        } else {
          el.style.borderColor = theme.border;
          el.style.backgroundColor = depth === 0 ? theme.border : theme.bg;
          el.style.color = depth === 0 ? '#ffffff' : theme.text;
        }

        el.style.left = node.x + 'px';
        el.style.top = node.y + 'px';
        el.dataset.id = node.id;

        const textSpan = document.createElement('div');
        textSpan.className = 'node-text';
        textSpan.textContent = node.text;
        el.appendChild(textSpan);

        // Drag singolo nodo & selezione
        setupNodeInteraction(el, node);
        nodesLayer.appendChild(el);
      });

      updateNodeToolbar();
    }

    function setupNodeInteraction(el, node) {
      let startX = 0, startY = 0, origX = 0, origY = 0, moved = false, raf = 0;

      el.addEventListener('pointerdown', (e) => {
        e.stopPropagation();
        startX = e.clientX;
        startY = e.clientY;
        origX = node.x;
        origY = node.y;
        moved = false;
        el.setPointerCapture(e.pointerId);

        const onMove = (ev) => {
          const dx = (ev.clientX - startX) / state.camera.scale;
          const dy = (ev.clientY - startY) / state.camera.scale;
          if (Math.hypot(dx, dy) > 4) {
            moved = true; el.classList.add('dragging');
            node.x = origX + dx;
            node.y = origY + dy;
            if (!raf) raf = requestAnimationFrame(() => { raf = 0; moveNodeLive(node, el); });   // un aggiornamento per fotogramma, senza ricostruire la mappa
          }
        };

        const onUp = (ev) => {
          el.releasePointerCapture(ev.pointerId);
          el.removeEventListener('pointermove', onMove);
          el.removeEventListener('pointerup', onUp);
          el.removeEventListener('pointercancel', onUp);

          if (moved) {
            if (raf) { cancelAnimationFrame(raf); raf = 0; }
            moveNodeLive(node, el); el.classList.remove('dragging');
            saveState();
          } else {
            // Click / Tap sul nodo
            if (state.flashcardMode && getNodeDepth(node.id) > 0 && !state.revealedIds.has(node.id)) {
              state.revealedIds.add(node.id);
              renderMap();
              return;
            }
            state.selectedNodeId = node.id;
            renderMap();
          }
        };

        el.addEventListener('pointermove', onMove);
        el.addEventListener('pointerup', onUp);
        el.addEventListener('pointercancel', onUp);
      });

      el.addEventListener('dblclick', (e) => {
        e.stopPropagation();
        openEditModal(node.id, 'text');
      });
    }

    function renderOutline() {
      document.getElementById('outline-doc-title').textContent = state.title;
      const rootUl = document.getElementById('outline-tree-root');
      rootUl.innerHTML = '';

      const rootNode = state.nodes.find(n => !n.parentId);
      if (!rootNode) return;

      function buildList(node) {
        const li = document.createElement('li');
        li.className = 'outline-item';

        const card = document.createElement('div');
        card.className = 'outline-card';

        const badge = document.createElement('span');
        badge.className = 'outline-badge';
        badge.style.backgroundColor = PALETTE[node.colorIdx % PALETTE.length].border;
        card.appendChild(badge);

        if (node.relation) {
          const rel = document.createElement('span');
          rel.className = 'outline-rel';
          rel.textContent = node.relation;
          card.appendChild(rel);
        }

        const textDiv = document.createElement('div');
        textDiv.className = 'outline-node-text';
        textDiv.contentEditable = true;
        textDiv.textContent = node.text;
        textDiv.addEventListener('blur', () => {
          const val = textDiv.textContent.trim();
          if (val && val !== node.text) {
            node.text = val;
            if (!node.parentId) {
              state.title = val;
              document.getElementById('map-title').value = val;
            }
            saveState();
            renderMap();
          }
        });
        textDiv.addEventListener('keydown', (e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            textDiv.blur();
          }
        });
        card.appendChild(textDiv);
        li.appendChild(card);

        const children = getChildren(node.id);
        if (children.length > 0) {
          const childUl = document.createElement('ul');
          childUl.className = 'outline-children';
          children.forEach(ch => childUl.appendChild(buildList(ch)));
          li.appendChild(childUl);
        }
        return li;
      }

      rootUl.appendChild(buildList(rootNode));
    }

    function renderAll() {
      renderMap();
      renderOutline();
    }

    /**
     * ============================================================================
     * 6. PAN, ZOOM (MOUSE + TOUCH PINCH) SUL CANVAS
     * ============================================================================
     */
    (function setupCanvasPanZoom() {
      let isPanning = false;
      let startPanX = 0, startPanY = 0;
      let activePointers = new Map();
      let initialPinchDist = null;
      let initialScale = 1;

      canvasContainer.addEventListener('pointerdown', (e) => {
        activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (activePointers.size === 1) {
          isPanning = true;
          startPanX = e.clientX - state.camera.x;
          startPanY = e.clientY - state.camera.y;
          canvasContainer.classList.add('grabbing');
          if (state.selectedNodeId) {
            state.selectedNodeId = null;
            renderMap();
          }
        } else if (activePointers.size === 2) {
          isPanning = false;
          const pts = Array.from(activePointers.values());
          initialPinchDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
          initialScale = state.camera.scale;
        }
      });

      window.addEventListener('pointermove', (e) => {
        if (!activePointers.has(e.pointerId)) return;
        activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

        if (activePointers.size === 2 && initialPinchDist) {
          const pts = Array.from(activePointers.values());
          const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
          const newScale = Math.min(Math.max(initialScale * (dist / initialPinchDist), 0.3), 2.2);
          state.camera.scale = newScale;
          updateCameraTransform();
        } else if (isPanning && activePointers.size === 1) {
          state.camera.x = e.clientX - startPanX;
          state.camera.y = e.clientY - startPanY;
          updateCameraTransform();
        }
      });

      const endPointer = (e) => {
        activePointers.delete(e.pointerId);
        if (activePointers.size < 2) initialPinchDist = null;
        if (activePointers.size === 0) {
          isPanning = false;
          canvasContainer.classList.remove('grabbing');
        }
      };

      window.addEventListener('pointerup', endPointer);
      window.addEventListener('pointercancel', endPointer);

      // Zoom con rotellina mouse
      canvasContainer.addEventListener('wheel', (e) => {
        e.preventDefault();
        const rect = canvasContainer.getBoundingClientRect();
        const mouseX = e.clientX - rect.left;
        const mouseY = e.clientY - rect.top;

        const zoomFactor = e.deltaY < 0 ? 1.1 : 0.9;
        const nextScale = Math.min(Math.max(state.camera.scale * zoomFactor, 0.3), 2.2);

        state.camera.x = mouseX - (mouseX - state.camera.x) * (nextScale / state.camera.scale);
        state.camera.y = mouseY - (mouseY - state.camera.y) * (nextScale / state.camera.scale);
        state.camera.scale = nextScale;
        updateCameraTransform();
      }, { passive: false });
    })();

    /**
     * ============================================================================
     * 7. EDITING NODI E TOOLBAR CONTESTUALE
     * ============================================================================
     */
    const nodeToolbar = document.getElementById('node-toolbar');
    const swatchesContainer = document.getElementById('color-swatches');

    PALETTE.forEach((p, idx) => {
      const btn = document.createElement('button');
      btn.className = 'swatch';
      btn.style.backgroundColor = p.border;
      btn.title = 'Cambia colore ramo';
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (!state.selectedNodeId) return;
        applyColorToSubtree(state.selectedNodeId, idx);
        renderAll();
        saveState();
      });
      swatchesContainer.appendChild(btn);
    });

    function applyColorToSubtree(nodeId, colorIdx) {
      const node = state.nodes.find(n => n.id === nodeId);
      if (!node) return;
      node.colorIdx = colorIdx;
      getChildren(nodeId).forEach(ch => applyColorToSubtree(ch.id, colorIdx));
    }

    function updateNodeToolbar() {
      if (!state.selectedNodeId || state.view !== 'map') {
        nodeToolbar.classList.remove('visible');
        return;
      }
      const node = state.nodes.find(n => n.id === state.selectedNodeId);
      if (!node) {
        nodeToolbar.classList.remove('visible');
        return;
      }
      nodeToolbar.classList.add('visible');
      const isRoot = !node.parentId;
      document.getElementById('tool-add-sibling').style.display = isRoot ? 'none' : 'flex';
      document.getElementById('tool-edit-rel').style.display = isRoot ? 'none' : 'flex';
      document.getElementById('tool-delete-node').style.display = isRoot ? 'none' : 'flex';
    }

    document.getElementById('tool-add-child').addEventListener('click', () => {
      if (!state.selectedNodeId) return;
      const parent = state.nodes.find(n => n.id === state.selectedNodeId);
      const newColor = parent.parentId ? parent.colorIdx : (getChildren(parent.id).length + 1) % PALETTE.length;
      const newNode = {
        id: uid(),
        parentId: parent.id,
        text: "Nuovo Concetto",
        relation: "collega",
        colorIdx: newColor,
        x: parent.x,
        y: parent.y + 140
      };
      state.nodes.push(newNode);
      state.selectedNodeId = newNode.id;
      applyAutoLayout();
      renderAll();
      openEditModal(newNode.id, 'text');
    });

    document.getElementById('tool-add-sibling').addEventListener('click', () => {
      if (!state.selectedNodeId) return;
      const curr = state.nodes.find(n => n.id === state.selectedNodeId);
      if (!curr || !curr.parentId) return;
      const newNode = {
        id: uid(),
        parentId: curr.parentId,
        text: "Nuovo Punto",
        relation: curr.relation || "",
        colorIdx: curr.colorIdx,
        x: curr.x + 180,
        y: curr.y
      };
      state.nodes.push(newNode);
      state.selectedNodeId = newNode.id;
      applyAutoLayout();
      renderAll();
      openEditModal(newNode.id, 'text');
    });

    document.getElementById('tool-edit-text').addEventListener('click', () => {
      if (state.selectedNodeId) openEditModal(state.selectedNodeId, 'text');
    });

    document.getElementById('tool-edit-rel').addEventListener('click', () => {
      if (state.selectedNodeId) openEditModal(state.selectedNodeId, 'relation');
    });

    document.getElementById('tool-delete-node').addEventListener('click', () => {
      if (!state.selectedNodeId) return;
      const node = state.nodes.find(n => n.id === state.selectedNodeId);
      if (!node || !node.parentId) return;

      const toDelete = new Set();
      function collect(id) {
        toDelete.add(id);
        getChildren(id).forEach(ch => collect(ch.id));
      }
      collect(node.id);

      state.nodes = state.nodes.filter(n => !toDelete.has(n.id));
      state.selectedNodeId = null;
      applyAutoLayout();
      renderAll();
      saveState();
      showToast('Ramo eliminato');
    });

    // Modale Editing Rapido
    let editingTarget = { id: null, field: 'text' };
    function openEditModal(nodeId, field) {
      const node = state.nodes.find(n => n.id === nodeId);
      if (!node) return;
      editingTarget = { id: nodeId, field };
      const modal = document.getElementById('modal-edit');
      const input = document.getElementById('edit-modal-input');
      document.getElementById('edit-modal-title').textContent = field === 'text' ? 'Modifica Testo Nodo' : 'Etichetta Relazione Ramo';
      document.getElementById('edit-modal-label').textContent = field === 'text' ? 'Testo del concetto:' : 'Parola legame (es. "causa", "si divide in"):';
      input.value = field === 'text' ? node.text : (node.relation || '');
      modal.classList.add('open');
      setTimeout(() => { input.focus(); input.select(); }, 50);
    }

    function commitEditModal() {
      const node = state.nodes.find(n => n.id === editingTarget.id);
      if (node) {
        const val = document.getElementById('edit-modal-input').value.trim();
        if (editingTarget.field === 'text' && val) {
          node.text = val;
          if (!node.parentId) {
            state.title = val;
            document.getElementById('map-title').value = val;
          }
        } else if (editingTarget.field === 'relation') {
          node.relation = val;
        }
        renderAll();
        saveState();
      }
      document.getElementById('modal-edit').classList.remove('open');
    }

    document.getElementById('btn-save-edit').addEventListener('click', () => { state.preset = false; commitEditModal(); });
    canvasContainer.addEventListener('pointerup', () => { if (state.preset && state.dragMoved) state.preset = false; });
    document.getElementById('edit-modal-input').addEventListener('keydown', (e) => {
      if (e.key === 'Enter') commitEditModal();
    });

    /**
     * ============================================================================
     * 8. GENERATORE AI (GEMINI 2.5 FLASH) + PARSER LOCALE INTELLIGENTE
     * ============================================================================
     */
    async function generateMapFromText(rawText, apiKey) {
      const cleanText = rawText.trim();
      if (!cleanText) {
        showToast('Inserisci prima un testo o un argomento!');
        return;
      }

      if (apiKey) {
        if (!window.AlgorAI.isFree(apiKey)) localStorage.setItem(API_KEY_STORAGE, apiKey);
        return await generateWithGemini(cleanText, apiKey);
      } else {
        return generateWithLocalParser(cleanText);
      }
    }

    async function generateWithGemini(text, apiKey) {
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`;
      const prompt = `Sei un esperto di didattica e mappe concettuali (criteri di Joseph Novak e apprendimento significativo, stile Algor Education).
Analizza il seguente testo o argomento e crea una mappa concettuale CHIARA, SINTETICA, GERARCHICA e DIDATTICAMENTE SOLIDA in italiano.
CRITERI OBBLIGATORI (segui tutti):
1. Un solo nodo radice (parentId: null) = concetto centrale / domanda focale dell'argomento.
2. 3-6 rami principali (livello 1): le idee più generali e inclusive. Ogni ramo deve essere un concetto distinto, non una frase.
3. Sotto-nodi (livello 2 e al massimo livello 3): concetti più specifici che dipendono dal padre. Non superare i 3 livelli di profondità.
4. Ogni nodo: massimo 4-7 parole, concetto nominale (niente verbi lunghi, niente frasi intere). Preferisci termini chiave del testo.
5. Campo "relation": parola o breve locuzione di legame (1-3 parole) che esprime il tipo di relazione (es. "è un tipo di", "causa", "include", "porta a", "si oppone a", "esempio di", "definito come", "dipende da"). Mai lasciare vuoto sui figli.
6. Nessuna ridondanza: un concetto appare una sola volta. I rami non devono ripetere lo stesso contenuto con parole diverse.
7. Copertura: tutti i concetti importanti del testo devono comparire; non inventare fatti, date, nomi o relazioni assenti dal testo.
8. Ordine: i rami principali seguono il filo logico del testo (prima contesto/definizione, poi caratteristiche, cause/effetti, esempi, conclusioni se presenti).
9. Adatto a studenti: linguaggio semplice, concetti comprensibili, niente tecnicismi inutili.
Restituisci ESCLUSIVAMENTE un oggetto JSON valido con questa struttura:
{
  "title": "Titolo Mappa",
  "nodes": [
    { "id": "n1", "parentId": null, "text": "Concetto Centrale", "relation": "" },
    { "id": "n2", "parentId": "n1", "text": "Ramo 1", "relation": "parola legame" }
  ]
}

Testo/Argomento:
${text}`;

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            responseMimeType: "application/json",
            temperature: 0.3
          }
        })
      });

      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData?.error?.message || `Errore API Gemini (${response.status})`);
      }

      const data = await response.json();
      const jsonText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!jsonText) throw new Error("Risposta AI vuota");

      const parsed = JSON.parse(jsonText);
      if (!parsed.nodes || !Array.isArray(parsed.nodes) || parsed.nodes.length === 0) {
        throw new Error("Struttura nodi non valida");
      }

      // Assegna colori coerenti per ramo principale
      const root = parsed.nodes.find(n => !n.parentId) || parsed.nodes[0];
      root.parentId = null;
      root.colorIdx = 0;

      const level1 = parsed.nodes.filter(n => n.parentId === root.id);
      level1.forEach((n, idx) => {
        n.colorIdx = (idx % (PALETTE.length - 1)) + 1;
      });

      parsed.nodes.forEach(n => {
        if (n.id !== root.id && n.parentId !== root.id) {
          const parent = parsed.nodes.find(p => p.id === n.parentId);
          n.colorIdx = parent ? parent.colorIdx : 1;
        }
        n.x = 0;
        n.y = 0;
      });

      return {
        title: parsed.title || root.text,
        nodes: parsed.nodes
      };
    }

    // Motore euristico offline che trasforma paragrafi, elenchi o frasi in una gerarchia
    function generateWithLocalParser(text) {
      const lines = text.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
      const nodes = [];

      // Caso A: Testo breve (argomento singolo)
      if (lines.length === 1 && text.split(/\s+/).length <= 8) {
        const topic = text.replace(/[.?!]+$/, '');
        nodes.push({ id: 'n1', parentId: null, text: topic, relation: '', colorIdx: 0, x: 0, y: 0 });
        const branches = [
          { text: "Definizione e Contesto", rel: "cos'è" },
          { text: "Caratteristiche Principali", rel: "elementi" },
          { text: "Cause o Origini", rel: "perché" },
          { text: "Conseguenze e Impatto", rel: "effetti" }
        ];
        branches.forEach((b, i) => {
          const cIdx = (i % (PALETTE.length - 1)) + 1;
          const bId = 'b_' + i;
          nodes.push({ id: bId, parentId: 'n1', text: b.text, relation: b.rel, colorIdx: cIdx, x: 0, y: 0 });
          nodes.push({ id: 'sub_' + i, parentId: bId, text: "Aggiungi dettaglio chiave", relation: "esempio", colorIdx: cIdx, x: 0, y: 0 });
        });
        return { title: topic, nodes };
      }

      // Caso B: Testo strutturato o paragrafi multipli
      let title = lines[0].replace(/^#+\s*/, '').replace(/[:.]+$/, '');
      if (title.length > 55) {
        title = title.split(/[.,;:]/)[0].slice(0, 50) + '...';
      }

      const rootId = 'root_1';
      nodes.push({ id: rootId, parentId: null, text: title, relation: '', colorIdx: 0, x: 0, y: 0 });

      // Suddividi il resto in blocchi / frasi
      const contentLines = lines.length > 1 ? lines.slice(1) : text.split(/(?<=[.!?])\s+/).slice(1);
      const segments = contentLines.length > 0 ? contentLines : text.split(/(?<=[.!?])\s+/);

      let currentBranchId = null;
      let branchCount = 0;

      segments.forEach((seg) => {
        const cleanSeg = seg.replace(/^[-*•\d.)]+\s*/, '').trim();
        if (!cleanSeg) return;

        // Se contiene ":" usa la parte prima come ramo principale e dopo come sotto-nodo
        const colonIdx = cleanSeg.indexOf(':');
        if (colonIdx > 2 && colonIdx < 45) {
          branchCount++;
          const cIdx = (branchCount % (PALETTE.length - 1)) + 1;
          const branchTitle = cleanSeg.slice(0, colonIdx).trim();
          const detail = cleanSeg.slice(colonIdx + 1).trim();

          currentBranchId = 'br_' + branchCount;
          nodes.push({ id: currentBranchId, parentId: rootId, text: branchTitle, relation: 'punto chiave', colorIdx: cIdx, x: 0, y: 0 });

          if (detail) {
            const subParts = detail.split(/[,;]/).map(s => s.trim()).filter(s => s.length > 2).slice(0, 3);
            subParts.forEach((sp, idx) => {
              nodes.push({
                id: `sub_${branchCount}_${idx}`,
                parentId: currentBranchId,
                text: sp.length > 65 ? sp.slice(0, 62) + '...' : sp,
                relation: 'include',
                colorIdx: cIdx,
                x: 0,
                y: 0
              });
            });
          }
        } else {
          // Crea un nuovo ramo principale ogni 2 frasi oppure se è un'intestazione breve
          if (!currentBranchId || cleanSeg.length < 48 || nodes.filter(n => n.parentId === currentBranchId).length >= 2) {
            branchCount++;
            if (branchCount > 6) return;
            const cIdx = (branchCount % (PALETTE.length - 1)) + 1;
            currentBranchId = 'br_' + branchCount;
            nodes.push({
              id: currentBranchId,
              parentId: rootId,
              text: cleanSeg.length > 60 ? cleanSeg.slice(0, 57) + '...' : cleanSeg,
              relation: 'concetto',
              colorIdx: cIdx,
              x: 0,
              y: 0
            });
          } else {
            const parent = nodes.find(n => n.id === currentBranchId);
            nodes.push({
              id: uid(),
              parentId: currentBranchId,
              text: cleanSeg.length > 65 ? cleanSeg.slice(0, 62) + '...' : cleanSeg,
              relation: 'dettaglio',
              colorIdx: parent ? parent.colorIdx : 1,
              x: 0,
              y: 0
            });
          }
        }
      });

      return { title, nodes };
    }

    /**
     * ============================================================================
     * 9. ESPORTAZIONE PNG PULITA E BACKUP JSON
     * ============================================================================
     */
    function buildMapCanvas(S) {
      if (!S.nodes.length) return null;
      const depthOf = id => { let d = 0, c = S.nodes.find(n => n.id === id); const seen = new Set(); while (c && c.parentId && !seen.has(c.id)) { seen.add(c.id); d++; c = S.nodes.find(n => n.id === c.parentId); } return d; };

      let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
      S.nodes.forEach(n => {
        minX = Math.min(minX, n.x - 160);
        maxX = Math.max(maxX, n.x + 160);
        minY = Math.min(minY, n.y - 70);
        maxY = Math.max(maxY, n.y + 70);
      });

      const pad = 60;
      const width = Math.max(800, Math.ceil(maxX - minX + pad * 2));
      const height = Math.max(600, Math.ceil(maxY - minY + pad * 2));
      const offsetX = -minX + pad;
      const offsetY = -minY + pad;

      const canvas = document.createElement('canvas');
      const scale = 2; // Alta risoluzione Retina
      canvas.width = width * scale;
      canvas.height = height * scale;
      const ctx = canvas.getContext('2d');
      ctx.scale(scale, scale);

      // Sfondo
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(0, 0, width, height);

      // Collegamenti
      S.nodes.forEach(node => {
        if (!node.parentId) return;
        const parent = S.nodes.find(p => p.id === node.parentId);
        if (!parent) return;

        const px = parent.x + offsetX;
        const py = parent.y + offsetY;
        const nx = node.x + offsetX;
        const ny = node.y + offsetY;
        const color = PALETTE[node.colorIdx % PALETTE.length].border;

        ctx.beginPath();
        ctx.moveTo(px, py);
        if (S.layoutMode === 'tree') {
          const midY = (py + ny) / 2;
          ctx.bezierCurveTo(px, midY, nx, midY, nx, ny);
        } else {
          ctx.quadraticCurveTo((px + nx) / 2, py, nx, ny);
        }
        ctx.strokeStyle = color;
        ctx.lineWidth = 2.5;
        ctx.stroke();

        // Etichetta relazione
        if (node.relation) {
          const lx = (px + nx) / 2;
          const ly = (py + ny) / 2;
          ctx.font = '600 11px Inter, sans-serif';
          const tw = ctx.measureText(node.relation).width + 14;
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.roundRect(lx - tw / 2, ly - 10, tw, 20, 10);
          ctx.fill();
          ctx.strokeStyle = '#cbd5e1';
          ctx.lineWidth = 1;
          ctx.stroke();

          ctx.fillStyle = '#475569';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(node.relation, lx, ly);
        }
      });

      // Nodi
      S.nodes.forEach(node => {
        const depth = depthOf(node.id);
        const theme = PALETTE[node.colorIdx % PALETTE.length];
        const nx = node.x + offsetX;
        const ny = node.y + offsetY;

        ctx.font = depth === 0 ? '700 15px Inter, sans-serif' : '600 13px Inter, sans-serif';
        const words = node.text.split(' ');
        const lines = [];
        let line = '';
        words.forEach(w => {
          const test = line ? line + ' ' + w : w;
          if (ctx.measureText(test).width > 210 && line) {
            lines.push(line);
            line = w;
          } else {
            line = test;
          }
        });
        if (line) lines.push(line);

        const boxW = Math.max(140, Math.min(240, Math.max(...lines.map(l => ctx.measureText(l).width)) + 32));
        const boxH = lines.length * 19 + 22;

        ctx.fillStyle = depth === 0 ? theme.border : theme.bg;
        ctx.strokeStyle = theme.border;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.roundRect(nx - boxW / 2, ny - boxH / 2, boxW, boxH, 12);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = depth === 0 ? '#ffffff' : theme.text;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        lines.forEach((l, i) => {
          const ly = ny - ((lines.length - 1) * 19) / 2 + i * 19;
          ctx.fillText(l, nx, ly);
        });
      });

      // Watermark discreto
      ctx.font = '500 11px Inter, sans-serif';
      ctx.fillStyle = '#94a3b8';
      ctx.textAlign = 'right';
      ctx.fillText('Creato con Vortex Study', width - 16, height - 14);

      return canvas;
    }

    function exportMapToPNG() {
      const canvas = buildMapCanvas(state); if (!canvas) return;
      const link = document.createElement('a');
      link.download = `${state.title.toLowerCase().replace(/[^a-z0-9]+/gi, '_') || 'mappa'}.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();
      showToast('Immagine PNG scaricata!');
    }

    // 41.5: stampa della mappa (stesso sistema della stampa lezione: #print-area + body.printing), in orizzontale e a pagina intera
    function printMap(src) {
      const S = src || state;
      const canvas = buildMapCanvas(S);
      if (!canvas) { showToast('La mappa è vuota: niente da stampare'); return false; }
      const area = document.getElementById('print-area'); if (!area) { showToast('Stampa non disponibile'); return false; }
      let url; try { url = canvas.toDataURL('image/png'); } catch (e) { showToast('Mappa troppo grande per la stampa'); return false; }
      area.innerHTML = `<h1>${escHtml(S.title || 'Mappa concettuale')}</h1><div class="p-sub">Mappa concettuale</div><div class="p-map"><img alt="Mappa concettuale: ${escHtml(S.title || '')}" src="${url}"></div>`;
      let ps = document.getElementById('print-page'); if (!ps) { ps = document.createElement('style'); ps.id = 'print-page'; document.head.appendChild(ps); }
      ps.textContent = '@page{size:A4 landscape;margin:10mm}';
      document.body.classList.add('printing');
      const done = () => { document.body.classList.remove('printing'); ps.textContent = ''; window.removeEventListener('afterprint', done); };
      window.addEventListener('afterprint', done);
      const img = area.querySelector('img');
      const go = () => setTimeout(() => { try { window.print(); } catch(e){window.VSLog&&VSLog.warn('map-core',e)} setTimeout(done, 1500); }, 60);
      if (img.complete) go(); else img.onload = go;
      return true;
    }


    /**
     * ============================================================================
     * 10. EVENT LISTENERS UI & CONTROLLI
     * ============================================================================
     */
    // Cambio Vista (Mappa <-> Riassunto)
    document.querySelectorAll('.view-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.view-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        state.view = btn.dataset.view;

        const isOutline = state.view === 'outline';
        document.getElementById('outline-view').classList.toggle('active', isOutline);
        document.body.classList.toggle('vs-outline-on', isOutline);   // 41.12: l'elenco sta SOPRA la mappa (prima la mappa fissa lo copriva)
        document.getElementById('canvas-controls').style.display = isOutline ? 'none' : 'flex';
        updateNodeToolbar();
        if (isOutline) renderOutline();
      });
    });

    // Titolo mappa sincronizzato
    document.getElementById('map-title').addEventListener('input', (e) => {
      state.title = e.target.value;
      const root = state.nodes.find(n => !n.parentId);
      if (root && state.title.trim()) {
        root.text = state.title.trim();
        renderAll();
      }
      saveState();
    });

    // Modalità Flashcard / Verifica
    document.getElementById('btn-flashcard').addEventListener('click', function () {
      state.flashcardMode = !state.flashcardMode;
      state.revealedIds.clear();
      this.classList.toggle('btn-active-mode', state.flashcardMode);
      renderMap();
      showToast(state.flashcardMode
        ? 'Modalità Verifica attiva: tocca i nodi nascosti per svelarli'
        : 'Modalità Verifica disattivata');
    });

    // Controlli Layout & Zoom
    document.getElementById('btn-layout-tree').addEventListener('click', () => {
      applyAutoLayout('tree');
      centerCamera();
      renderMap();
      showToast('Layout ad Albero applicato');
    });

    document.getElementById('btn-layout-radial').addEventListener('click', () => {
      applyAutoLayout('radial');
      centerCamera();
      renderMap();
      if (!window.__amAutoLayout) showToast('Layout Radiale applicato');   // 41.35: non più a ogni avvio da telefono
    });

    document.getElementById('btn-center-map').addEventListener('click', centerCamera);

    document.getElementById('btn-zoom-in').addEventListener('click', () => {
      state.camera.scale = Math.min(state.camera.scale * 1.18, 2.2);
      updateCameraTransform();
    });

    document.getElementById('btn-zoom-out').addEventListener('click', () => {
      state.camera.scale = Math.max(state.camera.scale * 0.85, 0.3);
      updateCameraTransform();
    });

    // Copia Riassunto negli appunti
    document.getElementById('btn-copy-outline').addEventListener('click', () => {
      const root = state.nodes.find(n => !n.parentId);
      if (!root) return;
      let lines = [`# ${state.title}\n`];
      function walk(node, indent) {
        if (node.parentId) {
          const rel = node.relation ? `[${node.relation}] ` : '';
          lines.push(`${'  '.repeat(indent)}- ${rel}${node.text}`);
        }
        getChildren(node.id).forEach(ch => walk(ch, indent + 1));
      }
      walk(root, 0);

      const ta = document.createElement('textarea');
      ta.value = lines.join('\n');
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
      showToast('Riassunto copiato negli appunti!');
    });

    // Gestione Modali
    document.querySelectorAll('[data-close]').forEach(btn => {
      btn.addEventListener('click', () => {
        document.getElementById(btn.dataset.close).classList.remove('open');
      });
    });

    document.getElementById('btn-open-ai').addEventListener('click', () => {
      const savedKey = localStorage.getItem(API_KEY_STORAGE) || '';
      document.getElementById('gemini-api-key').value = savedKey;
      document.getElementById('modal-ai').classList.add('open');
    });

    document.getElementById('btn-open-export').addEventListener('click', () => {
      document.getElementById('modal-export').classList.add('open');
    });

    // Preset nel modale AI
    document.querySelectorAll('.preset-card').forEach(card => {
      card.addEventListener('click', () => {
        loadPreset(card.dataset.preset, true);
        document.getElementById('modal-ai').classList.remove('open');
      });
    });

    // Esecuzione Generazione AI / Locale
    document.getElementById('btn-run-generate').addEventListener('click', async () => {
      const text = document.getElementById('ai-source-text').value;
      const apiKey = document.getElementById('gemini-api-key').value.trim() || window.AlgorAI.effectiveKey();
      const btn = document.getElementById('btn-run-generate');
      const label = document.getElementById('gen-btn-label');

      if (!text.trim()) {
        showToast('Scrivi o incolla un testo per iniziare');
        return;
      }

      btn.disabled = true;
      label.innerHTML = `<span class="spinner" style="display:inline-block;vertical-align:middle;margin-right:6px;"></span> Elaborazione...`;

      try {
        const result = await generateMapFromText(text, apiKey);
        state.title = result.title;
        state.mapId = null; state.lessonId = null; state.preset = false;
        state.nodes = result.nodes;
        state.selectedNodeId = null;
        state.revealedIds.clear();
        document.getElementById('map-title').value = state.title;

        applyAutoLayout('tree');
        centerCamera();
        renderAll();
        saveState();

        document.getElementById('modal-ai').classList.remove('open');
        showToast(apiKey ? 'Mappa generata con ' + window.AlgorAI.label() : 'Mappa generata con motore locale');
      } catch (err) {
        console.error(err);
        showToast('Errore AI: ' + err.message + '. Uso motore locale...');
        const fallback = generateWithLocalParser(text);
        state.title = fallback.title;
        state.mapId = null; state.lessonId = null; state.preset = false;
        state.nodes = fallback.nodes;
        applyAutoLayout('tree');
        centerCamera();
        renderAll();
        saveState();
        document.getElementById('modal-ai').classList.remove('open');
      } finally {
        btn.disabled = false;
        label.textContent = 'Genera Mappa';
      }
    });

    // 41.5: Le mie mappe (apri / stampa / elimina), «Salva ora» e «Stampa mappa»
    (function setupMapLibrary() {
      const closeMapModals = () => { ['modal-export', 'modal-maps'].forEach(id => { const m = document.getElementById(id); if (m) m.classList.remove('open'); }); };
      document.querySelectorAll('.maps-library').forEach(box => box.addEventListener('click', (e) => {
        const b = e.target.closest('[data-maplib]'); if (!b) return;
        const row = b.closest('.map-lib-row'), id = row && row.dataset.id, act = b.dataset.maplib;
        if (act === 'open') { if (openSavedMap(id)) { closeMapModals(); showToast('Mappa aperta'); } }
        else if (act === 'print') { const m = libRead().find(x => x.id === id); if (m) { closeMapModals(); printMap({ title: m.title, nodes: m.nodes, layoutMode: m.layoutMode }); } }
        else if (act === 'del') { const m = libRead().find(x => x.id === id); if (m && window.confirm('Eliminare la mappa «' + m.title + '»?')) deleteSavedMap(id); }
      }));
      const sv = document.getElementById('btn-save-map'); if (sv) sv.addEventListener('click', () => { saveToLibrary(true); showToast('Mappa salvata in «Le mie mappe»'); });
      const pr = document.getElementById('btn-print-map'); if (pr) pr.addEventListener('click', () => { document.getElementById('modal-export').classList.remove('open'); printMap(state); });
      const pr2 = document.getElementById('btn-print-map-quick'); if (pr2) pr2.addEventListener('click', () => printMap(state));
      ['modal-export', 'modal-maps'].forEach(id => { const mo = document.getElementById(id);
        if (mo) new MutationObserver(() => { if (mo.classList.contains('open')) renderLibrary(); }).observe(mo, { attributes: true, attributeFilter: ['class'] }); });
      renderLibrary();
    })();

    // Export / Import JSON & PNG
    document.getElementById('btn-export-png').addEventListener('click', exportMapToPNG);

    document.getElementById('btn-export-json').addEventListener('click', () => {
      const blob = new Blob([JSON.stringify({
        title: state.title,
        layoutMode: state.layoutMode,
        nodes: state.nodes
      }, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${state.title.toLowerCase().replace(/[^a-z0-9]+/gi, '_') || 'mappa'}.json`;
      a.click();
      URL.revokeObjectURL(url);
      showToast('Backup JSON esportato');
    });

    document.getElementById('input-import-json').addEventListener('change', (e) => {
      const file = e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = (ev) => {
        try {
          const data = JSON.parse(ev.target.result);
          if (!data.nodes || !Array.isArray(data.nodes)) throw new Error();
          state.title = data.title || 'Mappa Importata';
          state.layoutMode = data.layoutMode || 'tree';
          state.mapId = null; state.lessonId = null; state.preset = false;
          state.nodes = data.nodes;
          state.selectedNodeId = null;
          document.getElementById('map-title').value = state.title;
          centerCamera();
          renderAll();
          saveState();
          document.getElementById('modal-export').classList.remove('open');
          showToast('Mappa importata con successo!');
        } catch {
          showToast('File JSON non valido');
        }
      };
      reader.readAsText(file);
      e.target.value = '';
    });

    document.getElementById('btn-new-blank').addEventListener('click', () => {
      state.title = "Nuovo Argomento";
      state.layoutMode = "tree";
      state.mapId = null; state.lessonId = null; state.preset = false;
      state.nodes = [
        { id: "root_new", parentId: null, text: "Nuovo Argomento", relation: "", colorIdx: 0, x: 0, y: 0 },
        { id: "ch_1", parentId: "root_new", text: "Primo Concetto", relation: "inizia da", colorIdx: 1, x: 0, y: 0 }
      ];
      state.selectedNodeId = null;
      document.getElementById('map-title').value = state.title;
      applyAutoLayout('tree');
      centerCamera();
      renderAll();
      saveState();
      document.getElementById('modal-export').classList.remove('open');
      showToast('Creata nuova mappa');
    });

    // L'installazione è gestita da shell (VSInstall): pulsante, banner e istruzioni per iPhone

    // Avvio Applicazione
    window.addEventListener('load', () => {
      loadInitialState();
      applyAutoLayout(state.layoutMode);
      centerCamera();
      renderAll();
    });

    window.addEventListener('resize', () => {
      updateCameraTransform();
    });

    /**
     * ============================================================================
     * 11. TUTOR AVATAR INTERATTIVO (LEZIONE GUIDATA, LIP-SYNC, VOCE & Q&A)
     * ============================================================================
     */
    (function setupTutorAvatar() {
      const tutorWidget = document.getElementById('tutor-widget');
      const toggleBtn = document.getElementById('btn-toggle-tutor');
      const closeBtn = document.getElementById('btn-close-tutor');
      const playBtn = document.getElementById('tutor-play-btn');
      const playLabel = document.getElementById('tutor-play-label');
      const playIcon = document.getElementById('tutor-play-icon');
      const prevBtn = document.getElementById('tutor-prev-btn');
      const nextBtn = document.getElementById('tutor-next-btn');
      const speedBtn = document.getElementById('tutor-speed-btn');
      const muteBtn = document.getElementById('tutor-mute-btn');
      const speechBox = document.getElementById('tutor-speech-box');
      const statusLabel = document.getElementById('tutor-status-label');
      const stepCounter = document.getElementById('tutor-step-counter');
      const nodeTag = document.getElementById('tutor-node-tag');
      const progressBar = document.getElementById('tutor-progress-bar');
      const avatarMouth = document.getElementById('avatar-mouth');
      const browL = document.getElementById('avatar-brow-l');
      const browR = document.getElementById('avatar-brow-r');

      let lipSyncTimer = null;
      let italianVoice = null;

      // Caricamento voce italiana nativa
      function loadVoices() {
        if (!('speechSynthesis' in window)) return;
        const voices = window.speechSynthesis.getVoices();
        italianVoice = voices.find(v => v.lang.toLowerCase().startsWith('it') && v.name.includes('Google'))
          || voices.find(v => v.lang.toLowerCase().startsWith('it'))
          || null;
      }
      if ('speechSynthesis' in window) {
        loadVoices();
        window.speechSynthesis.onvoiceschanged = loadVoices;
      }

      // Espressioni e animazione bocca (lip-sync)
      function setAvatarExpression(mood) {
        if (!browL || !browR || !avatarMouth) return;   // 1.0.10: avatar assente → prima qui si interrompeva chi fermava la voce
        if (mood === 'thinking') {
          browL.setAttribute('d', 'M34 39 Q39 36 44 40');
          browR.setAttribute('d', 'M56 42 Q61 40 66 42');
          avatarMouth.setAttribute('d', 'M45 63 Q50 63 55 63');
          avatarMouth.setAttribute('fill-opacity', '0');
        } else if (mood === 'excited') {
          browL.setAttribute('d', 'M34 38 Q39 35 44 38');
          browR.setAttribute('d', 'M56 38 Q61 35 66 38');
          avatarMouth.setAttribute('d', 'M42 61 Q50 70 58 61 Z');
          avatarMouth.setAttribute('fill-opacity', '0.85');
        } else {
          // idle / default
          browL.setAttribute('d', 'M34 41 Q39 39 44 41');
          browR.setAttribute('d', 'M56 41 Q61 39 66 41');
          avatarMouth.setAttribute('d', 'M43 62 Q50 66 57 62');
          avatarMouth.setAttribute('fill-opacity', '0');
        }
      }

      function startLipSync() {
        stopLipSync();
        const shapes = [
          { d: 'M43 62 Q50 68 57 62 Q50 65 43 62 Z', op: '0.8' },
          { d: 'M45 61 Q50 71 55 61 Q50 66 45 61 Z', op: '0.9' },
          { d: 'M42 62 Q50 65 58 62', op: '0' },
          { d: 'M44 61 Q50 69 56 61 Q50 64 44 61 Z', op: '0.85' }
        ];
        let idx = 0;
        lipSyncTimer = setInterval(() => {
          if (!avatarMouth) return;
          const s = shapes[idx % shapes.length];
          avatarMouth.setAttribute('d', s.d);
          avatarMouth.setAttribute('fill-opacity', s.op);
          idx++;
        }, 135);
      }

      function stopLipSync() {
        if (lipSyncTimer) {
          clearInterval(lipSyncTimer);
          lipSyncTimer = null;
        }
        setAvatarExpression('idle');
      }

      function stopSpeech() {
        if ('speechSynthesis' in window) {
          window.speechSynthesis.cancel();
        }
        stopLipSync();
      }

      // Costruisce l'ordine pedagogico della lezione (visita in profondità pre-order)
      function buildLessonOrder() {
        const root = state.nodes.find(n => !n.parentId);
        if (!root) return [];
        const ordered = [];
        function traverse(node) {
          ordered.push(node);
          getChildren(node.id).forEach(ch => traverse(ch));
        }
        traverse(root);
        return ordered;
      }

      // Centra fluidamente la camera sul nodo attivo della spiegazione
      function focusCameraOnNode(node) {
        if (!node || state.view !== 'map') return;
        const rect = canvasContainer.getBoundingClientRect();
        const targetScale = Math.max(state.camera.scale, 1.05);
        // Sposta leggermente verso sinistra solo su desktop (barra laterale); su tablet/phone no
        const isDesktop = document.body && document.body.getAttribute('data-device') === 'desktop';
        const offsetX = isDesktop ? -140 : 0;
        const offsetY = isDesktop ? -20 : -95;

        state.camera.scale = targetScale;
        state.camera.x = (rect.width / 2 + offsetX) - node.x * targetScale;
        state.camera.y = (rect.height / 2 + offsetY) - node.y * targetScale;

        worldLayer.classList.add('smooth-camera');
        updateCameraTransform();
        setTimeout(() => worldLayer.classList.remove('smooth-camera'), 700);
      }

      // Genera la spiegazione didattica per un singolo nodo (Gemini API o Fallback Locale)
      async function getExplanationForNode(node) {
        const cacheKey = `${node.id}_${node.text}_${node.relation || ''}`;
        if (state.tutor.explanationsCache.has(cacheKey)) {
          return state.tutor.explanationsCache.get(cacheKey);
        }

        const apiKey = window.AlgorAI.effectiveKey();
        const parent = node.parentId ? state.nodes.find(p => p.id === node.parentId) : null;
        const children = getChildren(node.id);

        if (apiKey) {
          try {
            const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`;
            const prompt = `Sei il Prof. Leo, un tutor didattico empatico e chiaro che spiega una mappa concettuale a uno studente.
Argomento generale della mappa: "${state.title}".
Concetto attuale da spiegare: "${node.text}".
${parent ? `Concetto padre: "${parent.text}" (legame: "${node.relation || 'collegato a'}").` : 'Questo è il nodo centrale introduttivo.'}
${children.length > 0 ? `Sotto-concetti collegati: ${children.map(c => c.text).join(', ')}.` : 'È un nodo foglia di dettaglio.'}

Scrivi una spiegazione orale naturale, coinvolgente e chiara in italiano (massimo 2-3 frasi brevi) e una mini-domanda finale per stimolare lo studente.
Rispondi SOLO in JSON valido:
{ "speech": "testo della spiegazione", "question": "breve domanda di ripasso" }`;

            const res = await fetch(endpoint, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                contents: [{ parts: [{ text: prompt }] }],
                generationConfig: { responseMimeType: "application/json", temperature: 0.4 }
              })
            });

            if (res.ok) {
              const data = await res.json();
              const raw = data?.candidates?.[0]?.content?.parts?.[0]?.text;
              if (raw) {
                const parsed = JSON.parse(raw);
                state.tutor.explanationsCache.set(cacheKey, parsed);
                return parsed;
              }
            }
          } catch (err) {
            console.warn('Fallback tutor locale:', err);
          }
        }

        // Generatore didattico locale intelligente (offline)
        let speech = '';
        let question = '';

        if (!parent) {
          const branchNames = children.map(c => c.text).join(', ');
          speech = `Benvenuto nella lezione su "${node.text}". Questo è il cuore della nostra mappa concettuale${children.length > 0 ? `, da cui si sviluppano ${children.length} rami principali: ${branchNames}` : ''}.`;
          question = `Prova a ripetere con parole tue qual è il tema centrale che stiamo per esplorare.`;
        } else {
          const relPhrase = node.relation ? ` tramite il legame "${node.relation}"` : '';
          if (children.length > 0) {
            const subList = children.map(c => c.text).join(' e ');
            speech = `Passiamo ora a "${node.text}", che si collega a "${parent.text}"${relPhrase}. Per comprenderlo bene, lo suddividiamo in: ${subList}.`;
            question = `Quali sono gli elementi che compongono "${node.text}"?`;
          } else {
            speech = `Approfondiamo il dettaglio "${node.text}". Ricorda che questo concetto deriva direttamente da "${parent.text}"${relPhrase} ed è fondamentale per completare il quadro.`;
            question = `Come collegheresti "${node.text}" al concetto precedente "${parent.text}"?`;
          }
        }

        const result = { speech, question };
        state.tutor.explanationsCache.set(cacheKey, result);
        return result;
      }

      // Pronuncia il testo con Web Speech API + lip-sync + avanzamento automatico
      function speakText(text, autoAdvance = false) {
        stopSpeech();
        if (!state.tutor.voiceEnabled || !('speechSynthesis' in window)) {
          startLipSync();
          const estimatedMs = Math.min(Math.max(text.length * 48, 2200), 6500) / state.tutor.speed;
          setTimeout(() => {
            stopLipSync();
            if (autoAdvance && state.tutor.isPlaying) {
              advanceToNextStep();
            }
          }, estimatedMs);
          return;
        }

        const utterance = new SpeechSynthesisUtterance(text);
        if (italianVoice) utterance.voice = italianVoice;
        utterance.lang = 'it-IT';
        utterance.rate = state.tutor.speed;
        utterance.pitch = 1.03;

        utterance.onstart = () => {
          statusLabel.textContent = 'Sta spiegando...';
          startLipSync();
        };

        utterance.onend = () => {
          stopLipSync();
          statusLabel.textContent = state.tutor.isPlaying ? 'Passaggio successivo...' : 'In pausa';
          if (autoAdvance && state.tutor.isPlaying) {
            setTimeout(() => {
              if (state.tutor.isPlaying) advanceToNextStep();
            }, 650);
          }
        };

        utterance.onerror = () => {
          stopLipSync();
        };

        window.speechSynthesis.speak(utterance);
      }

      function updatePlayButtonUI() {
        if (state.tutor.isPlaying) {
          playLabel.textContent = 'Pausa';
          playIcon.innerHTML = `<rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/>`;
        } else {
          playLabel.textContent = state.tutor.currentStepIdx >= 0 ? 'Riprendi' : 'Spiega Lezione';
          playIcon.innerHTML = `<polygon points="5 3 19 12 5 21 5 3"/>`;
        }
      }

      async function goToStep(index, autoPlayNext = state.tutor.isPlaying) {
        state.tutor.steps = buildLessonOrder();
        if (state.tutor.steps.length === 0) return;

        if (index >= state.tutor.steps.length) {
          // Fine della lezione
          state.tutor.isPlaying = false;
          state.tutor.currentStepIdx = -1;
          updatePlayButtonUI();
          setAvatarExpression('excited');
          statusLabel.textContent = 'Lezione completata!';
          stepCounter.textContent = 'Completato 🎉';
          progressBar.style.width = '100%';
          const finishMsg = `Ottimo lavoro! Abbiamo completato tutta la mappa su "${state.title}". Puoi ora usare la modalità Verifica per metterti alla prova o farmi una domanda.`;
          speechBox.innerHTML = vsEscHtml(finishMsg);   // 42.9ag: titolo mappa = testo utente/AI, non HTML
          renderMap();
          centerCamera();
          speakText(finishMsg, false);
          return;
        }

        const clampedIdx = Math.max(0, index);
        state.tutor.currentStepIdx = clampedIdx;
        const currentNode = state.tutor.steps[clampedIdx];

        // Aggiorna UI e barra progresso
        const total = state.tutor.steps.length;
        stepCounter.textContent = `Concetto ${clampedIdx + 1} di ${total}`;
        nodeTag.textContent = getNodeDepth(currentNode.id) === 0 ? 'Tema Centrale' : `Livello ${getNodeDepth(currentNode.id)}`;
        progressBar.style.width = `${Math.round(((clampedIdx + 1) / total) * 100)}%`;
        prevBtn.disabled = clampedIdx <= 0;

        // Evidenzia nodo e centra camera
        renderMap();
        focusCameraOnNode(currentNode);

        setAvatarExpression('thinking');
        statusLabel.textContent = 'Preparo la spiegazione...';
        speechBox.innerHTML = `<span style="color:var(--text-muted)">Elaborazione spiegazione per <strong>${vsEscHtml(currentNode.text)}</strong>...</span>`;

        const explanation = await getExplanationForNode(currentNode);
        // Verifica che nel frattempo l'utente non abbia cambiato step
        if (state.tutor.currentStepIdx !== clampedIdx) return;

        speechBox.innerHTML = `
          <div>${vsEscHtml(explanation.speech).replace(/\n/g, '<br>')}</div>
          ${explanation.question ? `<div class="tutor-quiz-box"><strong>Spunto di riflessione:</strong> ${vsEscHtml(explanation.question)}</div>` : ''}
        `;

        speakText(explanation.speech, autoPlayNext);
      }

      function advanceToNextStep() {
        goToStep(state.tutor.currentStepIdx + 1, state.tutor.isPlaying);
      }

      // Apertura / Chiusura pannello Tutor
      function openTutor() {
        state.tutor.isOpen = true;
        tutorWidget.classList.add('open');
        toggleBtn.classList.add('active');
        state.tutor.steps = buildLessonOrder();
        updatePlayButtonUI();
        renderMap();
      }

      function closeTutor() {
        state.tutor.isOpen = false;
        state.tutor.isPlaying = false;
        state.tutor.currentStepIdx = -1;
        stopSpeech();
        tutorWidget.classList.remove('open');
        toggleBtn.classList.remove('active');
        renderMap();
      }

      toggleBtn.addEventListener('click', () => {
        if (state.tutor.isOpen) closeTutor();
        else openTutor();
      });

      closeBtn.addEventListener('click', closeTutor);

      playBtn.addEventListener('click', () => {
        if (state.tutor.isPlaying) {
          state.tutor.isPlaying = false;
          stopSpeech();
          statusLabel.textContent = 'In pausa';
          updatePlayButtonUI();
        } else {
          state.tutor.isPlaying = true;
          updatePlayButtonUI();
          const startIdx = state.tutor.currentStepIdx >= 0 ? state.tutor.currentStepIdx : 0;
          goToStep(startIdx, true);
        }
      });

      prevBtn.addEventListener('click', () => {
        const target = Math.max(0, state.tutor.currentStepIdx - 1);
        goToStep(target, state.tutor.isPlaying);
      });

      nextBtn.addEventListener('click', () => {
        const target = state.tutor.currentStepIdx < 0 ? 0 : state.tutor.currentStepIdx + 1;
        goToStep(target, state.tutor.isPlaying);
      });

      // Velocità voce (1x -> 1.25x -> 0.85x)
      const speeds = [1, 1.25, 0.85];
      speedBtn.addEventListener('click', () => {
        const nextIdx = (speeds.indexOf(state.tutor.speed) + 1) % speeds.length;
        state.tutor.speed = speeds[nextIdx];
        speedBtn.textContent = state.tutor.speed + 'x';
        showToast(`Velocità voce Tutor: ${state.tutor.speed}x`);
      });

      // Mute / Unmute voce
      muteBtn.addEventListener('click', () => {
        state.tutor.voiceEnabled = !state.tutor.voiceEnabled;
        if (!state.tutor.voiceEnabled) {
          stopSpeech();
          muteBtn.style.opacity = '0.45';
          showToast('Audio Tutor disattivato');
        } else {
          muteBtn.style.opacity = '1';
          showToast('Audio Tutor attivato');
        }
      });

      // Q&A Interattiva con il Tutor
      async function handleTutorQuestion(questionText) {
        const q = questionText.trim();
        if (!q) return;

        state.tutor.isPlaying = false;
        updatePlayButtonUI();
        stopSpeech();
        setAvatarExpression('thinking');
        statusLabel.textContent = 'Sto riflettendo...';
        speechBox.innerHTML = `<span style="color:var(--text-muted)">Analizzo la tua domanda: <em>"${vsEscHtml(q)}"</em>...</span>`;

        const activeNode = (state.tutor.currentStepIdx >= 0 && state.tutor.steps[state.tutor.currentStepIdx])
          ? state.tutor.steps[state.tutor.currentStepIdx]
          : (state.nodes.find(n => n.id === state.selectedNodeId) || state.nodes[0]);

        const apiKey = window.AlgorAI.effectiveKey();
        const mapContext = state.nodes.map(n => `- ${n.text}${n.relation ? ` (${n.relation})` : ''}`).join('\n');

        let answer = '';
        if (apiKey) {
          try {
            const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`;
            const prompt = `Sei il Prof. Leo, tutor AI. Rispondi in modo chiaro, amichevole e sintetico (max 3-4 frasi) in italiano alla domanda dello studente basandoti su questa mappa concettuale:
Titolo: ${state.title}
Nodi della mappa:
${mapContext}
Nodo attualmente in focus: "${activeNode ? activeNode.text : state.title}".
Domanda dello studente: "${q}"`;

            const res = await fetch(endpoint, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                contents: [{ parts: [{ text: prompt }] }],
                generationConfig: { temperature: 0.45 }
              })
            });
            if (res.ok) {
              const data = await res.json();
              answer = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
            }
          } catch (e) {
            console.warn('Q&A fallback locale:', e);
          }
        }

        // Risposta intelligente locale se offline o senza API key
        if (!answer) {
          const lower = q.toLowerCase();
          const root = state.nodes.find(n => !n.parentId);
          const mainBranches = root ? getChildren(root.id) : [];

          if (lower.includes('3 punti') || lower.includes('riassum')) {
            const top3 = mainBranches.slice(0, 3).map((b, i) => `${i + 1}) ${b.text}`).join('; ');
            answer = `Ecco "${state.title}" in 3 punti chiave: ${top3 || root.text}. Concentrati su come questi rami si collegano all'idea centrale!`;
          } else if (lower.includes('esempio')) {
            const target = activeNode || root;
            const kids = target ? getChildren(target.id) : [];
            answer = `Per visualizzare "${target.text}", immagina un caso concreto in cui entra in gioco ${kids.length > 0 ? kids[0].text : 'questo principio'}: osservarlo nella realtà ti aiuta a fissare subito il legame con "${state.title}".`;
          } else if (lower.includes('interroga') || lower.includes('domanda') || lower.includes('verifica')) {
            const target = activeNode || (mainBranches[0] || root);
            const kids = getChildren(target.id);
            answer = kids.length > 0
              ? `Ecco la mia domanda per te: sapresti elencare i ${kids.length} elementi collegati a "${target.text}" senza guardare i sotto-nodi?`
              : `Domanda lampo: come spiegheresti il concetto di "${target.text}" in una sola frase semplice?`;
          } else {
            const match = state.nodes.find(n => lower.includes(n.text.toLowerCase().slice(0, 8)));
            const focus = match || activeNode || root;
            const kids = getChildren(focus.id);
            answer = `Riguardo a "${focus.text}": nella mappa questo concetto è parte di "${state.title}"${kids.length > 0 ? ` e comprende ${kids.map(k => k.text).join(', ')}` : ''}. Vuoi che approfondiamo uno di questi rami?`;
          }
        }

        setAvatarExpression('excited');
        statusLabel.textContent = 'Risposta del Tutor';
        speechBox.innerHTML = `<div>${vsEscHtml(answer).replace(/\n/g, '<br>')}</div>`;
        speakText(answer, false);
      }

      document.getElementById('tutor-ask-form').addEventListener('submit', (e) => {
        e.preventDefault();
        const input = document.getElementById('tutor-ask-input');
        const val = input.value;
        input.value = '';
        handleTutorQuestion(val);
      });

      document.querySelectorAll('.suggestion-chip').forEach(chip => {
        chip.addEventListener('click', () => {
          handleTutorQuestion(chip.dataset.prompt);
        });
      });
    })();

window.VSApp = {
  toast: function (m) { return showToast(m); },
  get state() { return state; },
  uid: function () { return uid(); },
  palette: PALETTE,
  renderAll: function () { return renderAll(); },
  saveState: function () { return saveState(); },
  centerCamera: function () { return centerCamera(); },
  applyAutoLayout: function (mode) { return applyAutoLayout(mode); },
  savedMapFor: function (lessonId) { var m = libRead().filter(function (x) { return lessonId && x.lessonId === lessonId; })[0]; return m ? { id: m.id, title: m.title, at: m.at } : null; },
  openSavedMap: function (id) { return openSavedMap(id); },
  printMap: function (src) { return printMap(src); },
  library: function () { return libRead(); },
  loadMap: function (title, nodes, lessonId) {
    state.mapId = null; state.lessonId = lessonId || null; state.preset = false;
    state.title = title; state.nodes = nodes; state.selectedNodeId = null;
    state.revealedIds.clear();
    if (state.tutor && state.tutor.explanationsCache) state.tutor.explanationsCache.clear();
    var t = document.getElementById('map-title'); if (t) t.value = title;
    applyAutoLayout('tree'); centerCamera(); renderAll(); saveState();
  }
};

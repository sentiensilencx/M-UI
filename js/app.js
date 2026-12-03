document.addEventListener('DOMContentLoaded', () => {
    const d = document, 
          get = id => d.getElementById(id),
          chatInput = get('chat-input'), 
          attachBtn = get('attach-btn'), 
          fileUpload = get('file-upload'), 
          messagesArea = get('messages-area'), 
          inputArea = get('input-area'),
          settingsModal = get('settings-modal'), 
          startBtn = get('start-session-btn'), 
          apiUrl = get('api-url'), 
          apiKey = get('api-key'), 
          apiModel = get('api-model'), 
          urlGroup = get('url-group'), 
          modelGroup = get('model-group'),
          nameInput = get('user-name'),
          greetingName = get('greeting-name'),
          modelName = get('model-name'),
          chatList = get('chat-list'),
          chatTitle = get('chat-title');

    const CHATS_KEY = 'm-ui-chats';
    const SETTINGS_KEY = 'm-ui-settings';
    const instructInput = get('ai-instructions');
    const sysInput = get('sys-prompt');
    const braveInput = get('brave-key');

    let sUrl = '', sKey = '', sModel = '', sName = '', sInstruct = '', sSys = '', sBrave = '', aiFont = 'ovo', uiFont = 'finlandica-text', thinkFont = 'finlandica-text';
    try {
        const st = JSON.parse(localStorage.getItem(SETTINGS_KEY)) || {};
        sUrl = st.url || ''; sKey = st.key || ''; sModel = st.model || ''; sName = st.name || '';
        sInstruct = st.instructions || '';
        sSys = st.sys || '';
        sBrave = st.brave || '';
        if (st.aiFont) aiFont = st.aiFont;
        if (st.uiFont) uiFont = st.uiFont;
        if (st.thinkFont) thinkFont = st.thinkFont;
        apiUrl.value = sUrl; apiKey.value = sKey; apiModel.value = sModel; nameInput.value = sName; braveInput.value = sBrave;
    } catch { }
    instructInput.value = sInstruct;
    sysInput.value = sSys;
    const aiFontRadio = d.querySelector(`input[name="ai-font"][value="${aiFont}"]`);
    if (aiFontRadio) aiFontRadio.checked = true;
    const uiFontRadio = d.querySelector(`input[name="ui-font"][value="${uiFont}"]`);
    if (uiFontRadio) uiFontRadio.checked = true;
    const thinkFontRadio = d.querySelector(`input[name="think-font"][value="${thinkFont}"]`);
    if (thinkFontRadio) thinkFontRadio.checked = true;
    function applyFonts() {
        const aiMap = { fenix: "'Fenix', serif", ovo: "'Ovo', serif", 'finlandica-text': "'Finlandica Text', sans-serif", sentient: "'Sentient', serif" };
        const uiMap = { 'finlandica-text': "'Finlandica Text', sans-serif", geist: "'Geist', sans-serif" };
        d.documentElement.style.setProperty('--font-ai', aiMap[aiFont] || aiMap.ovo);
        d.documentElement.style.setProperty('--font-ui', uiMap[uiFont] || uiMap['finlandica-text']);
        d.documentElement.style.setProperty('--font-think', uiMap[thinkFont] || uiMap['finlandica-text']);
    }
    applyFonts();
    updateGreeting();
    updateModelLabel();
    let currentId = null;
    let currentMsgs = [];

    // 1. SETTINGS
    [apiUrl, apiModel, apiKey, nameInput].forEach(el => el.addEventListener('keydown', e => {
        if (e.key === 'Enter') startBtn.click();
    }));

    d.querySelectorAll('input[name="api-provider"]').forEach(r => {
        r.addEventListener('change', e => {
            const v = e.target.value, isCustom = v === 'custom';
            urlGroup.style.display = modelGroup.style.display = isCustom ? 'block' : 'none';
            
            if (v === 'openai') { apiUrl.value = 'https://api.openai.com/v1'; apiModel.value = 'gpt-4o-mini'; }
            else if (v === 'deepseek') { apiUrl.value = 'https://api.deepseek.com'; apiModel.value = 'deepseek-chat'; }
            else if (v === 'openrouter') { apiUrl.value = 'https://openrouter.ai/api/v1'; apiModel.value = 'openrouter/free'; }
        });
    });

    function restoreProvider() {
        const presets = { openai: ['https://api.openai.com/v1', 'gpt-4o-mini'], deepseek: ['https://api.deepseek.com', 'deepseek-chat'], openrouter: ['https://openrouter.ai/api/v1', 'openrouter/free'] };
        let prov = '';
        for (const name in presets) {
            if (presets[name][0] === apiUrl.value && presets[name][1] === apiModel.value) prov = name;
        }
        if (!prov && apiUrl.value) prov = 'custom';
        if (!prov && !apiUrl.value) { apiUrl.value = presets.openrouter[0]; apiModel.value = presets.openrouter[1]; }
        const radio = d.querySelector('input[name="api-provider"][value="' + (prov || 'openrouter') + '"]');
        if (radio) radio.checked = true;
        urlGroup.style.display = modelGroup.style.display = prov === 'custom' ? 'block' : 'none';
    }
    restoreProvider();

    const settingsError = get('settings-error');
    function showSettingsError(text) {
        settingsError.textContent = text;
        settingsError.hidden = false;
    }
    function hideSettingsError() { settingsError.hidden = true; }

    function openSettings() {
        settingsModal.classList.remove('closing');
        settingsModal.style.display = 'flex';
        startBtn.style.display = 'none';
        hideSettingsError();
    }

    const markDirty = () => { startBtn.style.display = 'inline-flex'; hideSettingsError(); };
    [apiUrl, apiModel, apiKey, nameInput, instructInput, sysInput, braveInput].forEach(el => el.addEventListener('input', markDirty));
    d.querySelectorAll('input[name="api-provider"], input[name="ai-font"], input[name="ui-font"], input[name="think-font"]').forEach(el => el.addEventListener('change', markDirty));

    function closeSettings() {
        if (settingsModal.style.display === 'none' || settingsModal.classList.contains('closing')) return;
        settingsModal.classList.add('closing');
        setTimeout(() => {
            settingsModal.classList.remove('closing');
            settingsModal.style.display = 'none';
        }, 200);
    }

    get('settings-btn').addEventListener('click', openSettings);
    get('close-settings-btn').addEventListener('click', closeSettings);

    // MODEL PICKER
    const modelMenu = get('model-menu');
    function closeModelMenu() { modelMenu.hidden = true; }
    function positionModelMenu() {
        const r = get('model-btn').getBoundingClientRect();
        modelMenu.style.left = Math.max(8, r.left) + 'px';
        modelMenu.style.bottom = (d.documentElement.clientHeight - r.top + 8) + 'px';
    }
    get('model-btn').addEventListener('click', async (e) => {
        e.stopPropagation();
        if (!modelMenu.hidden) { closeModelMenu(); return; }
        positionModelMenu();
        modelMenu.textContent = '';
        const loading = d.createElement('button');
        loading.type = 'button';
        loading.disabled = true;
        loading.textContent = 'Loading models\u2026';
        modelMenu.appendChild(loading);
        modelMenu.hidden = false;
        let list = [];
        try {
            const res = await fetch(sUrl.replace(/\/+$/, '') + '/models', { headers: sKey ? { 'Authorization': 'Bearer ' + sKey } : {} });
            if (res.ok) {
                const j = await res.json();
                list = (j.data || j.models || []).map(x => typeof x === 'string' ? x : x.id).filter(Boolean);
            }
        } catch { }
        if (modelMenu.hidden) return;
        modelMenu.textContent = '';
        if (!list.length) {
            const err = d.createElement('button');
            err.type = 'button';
            err.disabled = true;
            err.textContent = 'No models found \u2014 check URL/key in Settings.';
            modelMenu.appendChild(err);
            return;
        }
        if (sModel && !list.includes(sModel)) list.unshift(sModel);
        list.forEach(id => {
            const b = d.createElement('button');
            b.type = 'button';
            b.textContent = id;
            b.title = id;
            if (id === sModel) b.classList.add('current');
            b.addEventListener('click', (ev) => {
                ev.stopPropagation();
                sModel = id;
                modelName.textContent = id;
                apiModel.value = id;
                try {
                    const st = JSON.parse(localStorage.getItem(SETTINGS_KEY)) || {};
                    st.model = id;
                    localStorage.setItem(SETTINGS_KEY, JSON.stringify(st));
                } catch { }
                closeModelMenu();
            });
            modelMenu.appendChild(b);
        });
    });
    modelMenu.addEventListener('click', e => e.stopPropagation());

    // Sidebar toggle
    const sidebar = d.querySelector('.sidebar');
    function toggleSidebar() {
        const hidden = sidebar.classList.toggle('hidden');
        d.body.classList.toggle('sidebar-hidden', hidden);
    }
    get('sidebar-toggle-btn').addEventListener('click', toggleSidebar);
    get('topbar-toggle-btn').addEventListener('click', toggleSidebar);
    get('projects-sidebar-btn').addEventListener('click', toggleSidebar);
    get('artifacts-sidebar-btn').addEventListener('click', toggleSidebar);
    d.addEventListener('keydown', e => {
        if (e.ctrlKey && !e.shiftKey && !e.altKey && e.key.toLowerCase() === 'b') {
            e.preventDefault();
            toggleSidebar();
        }
    });

    // Category tabs
    d.querySelectorAll('.settings-cat').forEach(cat => {
        cat.addEventListener('click', () => {
            d.querySelectorAll('.settings-cat').forEach(c => c.classList.toggle('active', c === cat));
            d.querySelectorAll('.settings-pane').forEach(p => p.hidden = p.dataset.pane !== cat.dataset.cat);
        });
    });

    startBtn.addEventListener('click', () => {
        const u = apiUrl.value.trim(), k = apiKey.value.trim().replace(/^bearer\s+/i, ''), m = apiModel.value.trim();
        if (u && k && m) {
            sUrl = u; sKey = k; sModel = m;
            sName = nameInput.value.trim();
            sInstruct = instructInput.value.trim();
            sSys = sysInput.value.trim();
            sBrave = braveInput.value.trim();
            const chosenFont = d.querySelector('input[name="ai-font"]:checked');
            aiFont = chosenFont ? chosenFont.value : 'ovo';
            const uiChoice = d.querySelector('input[name="ui-font"]:checked');
            uiFont = uiChoice ? uiChoice.value : 'finlandica-text';
            const thinkChoice = d.querySelector('input[name="think-font"]:checked');
            thinkFont = thinkChoice ? thinkChoice.value : 'finlandica-text';
            applyFonts();
            localStorage.setItem(SETTINGS_KEY, JSON.stringify({ url: sUrl, key: sKey, model: sModel, name: sName, instructions: sInstruct, sys: sSys, brave: sBrave, aiFont: aiFont, uiFont: uiFont, thinkFont: thinkFont }));
            updateGreeting();
            updateModelLabel();
            startBtn.style.display = 'none';
            hideSettingsError();
            closeSettings();
        }
        else {
            const missing = [];
            if (!u) missing.push('API URL');
            if (!k) missing.push('API Key');
            if (!m) missing.push('Model');
            showSettingsError('Please provide: ' + missing.join(', ') + '.');
        }
    });

    function updateGreeting() {
        greetingName.textContent = presetMessage();
    }

    function updateModelLabel() {
        modelName.textContent = sModel || 'Model';
    }

    // 2. CONTROLS
    get('restart-btn').addEventListener('click', () => {
        sUrl = sKey = sModel = sName = sInstruct = sSys = sBrave = ''; // Zero-Knowledge Flush
        apiKey.value = nameInput.value = instructInput.value = sysInput.value = '';
        aiFont = 'ovo'; uiFont = 'finlandica-text'; thinkFont = 'finlandica-text';
        const defaultFontRadio = d.querySelector('input[name="ai-font"][value="ovo"]');
        if (defaultFontRadio) defaultFontRadio.checked = true;
        const defaultUiRadio = d.querySelector('input[name="ui-font"][value="finlandica-text"]');
        if (defaultUiRadio) defaultUiRadio.checked = true;
        const defaultThinkRadio = d.querySelector('input[name="think-font"][value="finlandica-text"]');
        if (defaultThinkRadio) defaultThinkRadio.checked = true;
        applyFonts();
        currentId = null;
        currentMsgs = [];
        localStorage.removeItem(CHATS_KEY);
        localStorage.removeItem(SETTINGS_KEY);
        messagesArea.querySelectorAll('.message').forEach(m => m.remove());
        showGreeting();
        renderChatList();
        updateGreeting();
        updateModelLabel();
        showView('chat');
        closeSettings();
    });

    get('new-chat-btn').addEventListener('click', () => {
        currentId = null;
        currentChatProjectId = null;
        currentMsgs = [];
        messagesArea.querySelectorAll('.message').forEach(m => m.remove());
        showGreeting();
        showView('chat');
        renderChatList();
    });

    // 3. INPUT & FILE HANDLING
    let busy = false;
    let genAbort = null;
    function updateSendState() {
        get('send-btn').disabled = !busy && !chatInput.value.trim() && !fileUpload.files.length;
    }
    chatInput.addEventListener('input', function() { this.style.height = 'auto'; this.style.height = this.scrollHeight + 'px'; updateSendState(); });
    updateSendState();
    chatInput.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleMsg(); } });
    get('send-btn').addEventListener('click', () => { if (busy) { if (genAbort) genAbort.abort(); return; } handleMsg(); });


    attachBtn.addEventListener('click', () => fileUpload.click());
    fileUpload.addEventListener('change', function() {
        if (this.files.length > 0) { get('file-name').textContent = this.files[0].name; get('file-preview').style.display = 'inline-flex'; }
        updateSendState();
    });
    get('remove-file-btn').addEventListener('click', () => { fileUpload.value = ''; get('file-preview').style.display = 'none'; updateSendState(); });

    // 4. UI RENDERING
    function showGreeting() {
        const g = d.querySelector('.greeting');
        if (g) { g.style.display = ''; }
    }

    function renderMarkdown(el, text) {
        if (typeof marked === 'undefined' || typeof DOMPurify === 'undefined') { el.textContent = text; return; }
        el.innerHTML = DOMPurify.sanitize(marked.parse(text, { gfm: true, breaks: true }));
    }

    function lastBoundary(s, after) {
        let i = s.lastIndexOf('\n\n');
        while (i > after) {
            const fences = (s.slice(0, i).match(/```/g) || []).length;
            if (fences % 2 === 0) return i;
            i = s.lastIndexOf('\n\n', i - 1);
        }
        return -1;
    }

    function scrollBottom(force) {
        const near = messagesArea.scrollHeight - messagesArea.scrollTop - messagesArea.clientHeight < 80;
        if (force || near) messagesArea.scrollTop = messagesArea.scrollHeight;
    }


    function showView(name) {
        const isChat = name === 'chat';
        get('chat-column').hidden = !isChat;
        d.querySelector('.chat-topbar').hidden = !isChat;
        messagesArea.hidden = !isChat;
        inputArea.hidden = !isChat;
        get('projects-view').hidden = name !== 'projects';
        get('artifacts-view').hidden = name !== 'artifacts';
        get('projects-nav-btn').classList.toggle('active', name === 'projects');
        get('artifacts-nav-btn').classList.toggle('active', name === 'artifacts');
    }

    function presetMessage() {
        const h = new Date().getHours();
        if (h < 6) return 'Hello, night owl.';
        if (h < 12) return 'Mandela and Chai time?';
        if (h < 18) return "Let's noodle";
        if (h < 22) return sName ? 'Good evening, ' + sName : 'Good evening.';
        return 'Late working?';
    }
    setInterval(updateGreeting, 60000);


    function appendMsg(role, text, reasoning, thinkLabel) {
        const g = d.querySelector('.greeting');
        if (g && g.style.display !== 'none') { g.style.display = 'none'; }

        const div = d.createElement('div'), c = d.createElement('div');
        div.className = `message ${role}-message`; c.className = 'message-content';
        
        if (role === 'ai') {
            if (reasoning) {
                const wrap = d.createElement('div'); wrap.className = 'thinking-block';
                const head = d.createElement('button'); head.type = 'button'; head.className = 'thinking-toggle'; head.innerHTML = (thinkLabel || 'Thinking') + ' ' + THINK_CHEV;
                const trace = d.createElement('div'); trace.className = 'thinking-trace'; trace.hidden = true; renderTrace(trace, reasoning);
                head.addEventListener('click', () => { trace.hidden = !trace.hidden; head.classList.toggle('open', !trace.hidden); });
                wrap.appendChild(head); wrap.appendChild(trace);
                c.appendChild(wrap);
            }
            const body = d.createElement('div');
            const segs = artifactSegments(text);
            if (segs) {
                segs.forEach(sg => {
                    if (sg.artifact) body.appendChild(artifactCard(sg.artifact.name, sg.artifact.content));
                    else if (sg.text.trim()) { const b = d.createElement('div'); renderMarkdown(b, sg.text); body.appendChild(b); }
                });
            } else renderMarkdown(body, text);
            if (typeof hljs !== 'undefined') body.querySelectorAll('pre code').forEach(b => hljs.highlightElement(b));
            c.appendChild(body);
        } else renderMarkdown(c, text);
        
        div.appendChild(c);
        const bar = d.createElement('div'); bar.className = 'msg-actions';
        const copy = d.createElement('button'); copy.type = 'button'; copy.title = 'Copy';
        copy.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>';
        copy.addEventListener('click', () => copyText(text, copy));
        bar.appendChild(copy);
        if (role === 'ai') {
            const re = d.createElement('button'); re.type = 'button'; re.title = 'Regenerate';
            re.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a9 9 0 1 1-2.64-6.36"/><path d="M21 3v6h-6"/></svg>';
            re.addEventListener('click', () => { if (!busy && messagesArea.lastElementChild === div) regenerate(); });
            bar.appendChild(re);
        }
        div.appendChild(bar);
        messagesArea.appendChild(div);
        scrollBottom(role === 'user');
        return c;
    }

    function showThinking() {
        const g = d.querySelector('.greeting');
        if (g && g.style.display !== 'none') { g.style.display = 'none'; }
        const div = d.createElement('div'), c = d.createElement('div');
        div.className = 'message ai-message'; c.className = 'thinking-indicator';
        c.textContent = thinkWord;
        div.appendChild(c); messagesArea.appendChild(div);
        scrollBottom(false);
        return div;
    }

    // 5. CHAT PERSISTENCE (localStorage, JSON only — nothing leaves the browser)
    function loadChats() {
        try { return JSON.parse(localStorage.getItem(CHATS_KEY)) || []; } catch { return []; }
    }

    function saveChats(list) {
        localStorage.setItem(CHATS_KEY, JSON.stringify(list));
    }

    function saveCurrent() {
        if (!currentMsgs.length) return;
        if (currentId === null) currentId = Date.now();
        const list = loadChats();
        const firstUser = currentMsgs.find(m => m.role === 'user');
        const title = (firstUser ? firstUser.content : 'New chat').slice(0, 34);
        const existing = list.find(c => c.id === currentId);
        if (existing) { existing.messages = currentMsgs; if (!existing.title || existing.title === title) existing.title = title; }
        else list.push({ id: currentId, title: title, messages: currentMsgs, projectId: currentChatProjectId || undefined });
        saveChats(list);
        renderChatList();
        renderSidebarProjects();
    }

    function renderChatList() {
        chatList.innerHTML = '';
        const cur = currentId === null ? null : loadChats().find(c => c.id === currentId);
        chatTitle.textContent = cur ? cur.title : 'New chat';
        loadChats().filter(c => !c.projectId).forEach(c => {
            const item = d.createElement('span');
            item.className = 'chat-item' + (c.id === currentId ? ' active' : '');
            item.textContent = c.title;
            item.dataset.id = c.id;
            item.addEventListener('click', () => openChat(c.id));
            item.addEventListener('contextmenu', e => {
                if (e.target.tagName === 'INPUT') return;
                e.preventDefault();
                openChatMenu(e.clientX, e.clientY, c.id);
            });
            item.addEventListener('dblclick', () => startRename(c.id));
            chatList.appendChild(item);
        });
    }

    function openChat(id) {
        const chat = loadChats().find(c => c.id === id);
        if (!chat) return;
        currentId = id;
        currentChatProjectId = chat.projectId || null;
        currentMsgs = chat.messages.map(m => ({ role: m.role, content: m.content, reasoning: m.reasoning }));
        messagesArea.querySelectorAll('.message').forEach(m => m.remove());
        showGreeting();
        currentMsgs.forEach(m => appendMsg(m.role, m.content, m.reasoning));
        renderChatList();
        renderSidebarProjects();
        showView('chat');
    }

    let menuChatId = null;

    function openChatMenu(x, y, id) {
        menuChatId = id;
        const menu = get('chat-context-menu');
        menu.hidden = false;
        menu.style.left = Math.min(x, window.innerWidth - 160) + 'px';
        menu.style.top = Math.min(y, window.innerHeight - 110) + 'px';
    }

    function closeChatMenu() {
        menuChatId = null;
        get('chat-context-menu').hidden = true;
    }

    async function deleteChat(id) {
        if (!(await askConfirm('Delete this chat?'))) return;
        saveChats(loadChats().filter(c => c.id !== id));
        if (currentId === id) {
            currentId = null;
            currentMsgs = [];
            messagesArea.querySelectorAll('.message').forEach(m => m.remove());
            showGreeting();
        }
        renderChatList();
        renderSidebarProjects();
    }

    function startRename(id) {
        closeChatMenu();
        const item = chatList.querySelector('.chat-item[data-id="' + id + '"]');
        if (!item || item.querySelector('input')) return;
        const chat = loadChats().find(c => c.id === id);
        if (!chat) return;
        const input = d.createElement('input');
        input.type = 'text';
        input.value = chat.title;
        item.textContent = '';
        item.appendChild(input);
        input.focus();
        input.select();
        let done = false;
        const commit = (save) => {
            if (done) return;
            done = true;
            const v = input.value.trim();
            if (save && v) {
                const list = loadChats();
                const t = list.find(c => c.id === id);
                if (t) t.title = v;
                saveChats(list);
            }
            renderChatList();
        };
        input.addEventListener('keydown', e => {
            e.stopPropagation();
            if (e.key === 'Enter') { e.preventDefault(); commit(true); }
            else if (e.key === 'Escape') commit(false);
        });
        input.addEventListener('click', e => e.stopPropagation());
        input.addEventListener('blur', () => commit(true));
    }

    function setSendBusy(on) {
        const btn = get('send-btn');
        if (on) {
            btn.innerHTML = '<span class="stop-glyph"></span>';
            btn.title = 'Stop generating';
            btn.disabled = false;
        } else {
            btn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V5M5 12l7-7 7 7"/></svg>';
            btn.title = 'Send message';
            btn.disabled = !chatInput.value.trim() && !fileUpload.files.length;
        }

    }

    let thinkWord = 'Thinking';
    const THINK_CHEV = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18l6-6-6-6"/></svg>';
    let confirmResolve = null;

    function askConfirm(text) {
        get('confirm-text').textContent = text;
        get('confirm-modal').hidden = false;
        return new Promise(res => { confirmResolve = res; });
    }

    function settleConfirm(v) {
        get('confirm-modal').hidden = true;
        if (confirmResolve) { confirmResolve(v); confirmResolve = null; }
    }

    d.addEventListener('click', () => { closeChatMenu(); closeModelMenu(); closeProjectMenu(); });
    d.addEventListener('keydown', e => {
        if (e.key === 'Escape') {
            closeModelMenu();
            if (!get('confirm-modal').hidden) settleConfirm(false);
        }
    });
    get('confirm-ok-btn').addEventListener('click', () => settleConfirm(true));
    get('confirm-cancel-btn').addEventListener('click', () => settleConfirm(false));
    get('rename-chat-btn').addEventListener('click', () => {
        const id = menuChatId;
        closeChatMenu();
        if (id !== null) startRename(id);
    });
    get('delete-chat-btn').addEventListener('click', () => {
        const id = menuChatId;
        closeChatMenu();
        if (id !== null) deleteChat(id);
    });
    let menuProjectId = null;
    function openProjectMenu(x, y, id) {
        menuProjectId = id;
        const menu = get('project-context-menu');
        menu.hidden = false;
        menu.style.left = Math.min(x, window.innerWidth - 160) + 'px';
        menu.style.top = Math.min(y, window.innerHeight - 110) + 'px';
    }
    function closeProjectMenu() {
        menuProjectId = null;
        get('project-context-menu').hidden = true;
    }
    function startProjectRename(id) {
        const nameBtn = get('sidebar-project-list').querySelector('.project-group[data-id="' + id + '"] .project-group-name');
        if (!nameBtn || nameBtn.querySelector('input')) return;
        const p = loadProjects().find(q => q.id === id);
        if (!p) return;
        const input = d.createElement('input');
        input.type = 'text';
        input.value = p.name;
        nameBtn.textContent = '';
        nameBtn.appendChild(input);
        input.focus();
        input.select();
        let done = false;
        const commit = save => {
            if (done) return;
            done = true;
            const list = loadProjects();
            const q = list.find(q => q.id === id);
            if (q && save) {
                q.name = input.value.trim() || q.name;
                saveProjects(list);
                if (currentProjectId === id) get('project-name').value = q.name;
            }
            renderSidebarProjects();
            if (currentProjectId === id) renderProjects();
        };
        input.addEventListener('keydown', e => {
            if (e.key === 'Enter') commit(true);
            else if (e.key === 'Escape') commit(false);
        });
        input.addEventListener('blur', () => commit(true));
        input.addEventListener('click', e => e.stopPropagation());
    }
    get('rename-project-btn').addEventListener('click', () => {
        const id = menuProjectId;
        closeProjectMenu();
        if (id !== null) startProjectRename(id);
    });
    get('delete-project-btn').addEventListener('click', async () => {
        const id = menuProjectId;
        closeProjectMenu();
        if (id === null) return;
        if (!(await askConfirm('Delete this project, its files and its chats?'))) return;
        saveProjects(loadProjects().filter(p => p.id !== id));
        saveChats(loadChats().filter(c => c.projectId !== id));
        if (currentProjectId === id) currentProjectId = null;
        if (currentId !== null && !loadChats().find(c => c.id === currentId)) {
            currentId = null;
            currentChatProjectId = null;
            currentMsgs = [];
            messagesArea.querySelectorAll('.message').forEach(m => m.remove());
            showGreeting();
        }
        renderProjects();
        renderChatList();
    });

    renderChatList();

    // ARTIFACTS & PROJECTS
    const ARTIFACTS_KEY = 'm-ui-artifacts';
    const PROJECTS_KEY = 'm-ui-projects';
    const ARTIFACT_RULE = 'When you produce a complete file the user will want to keep (a program, a script, a web page, or a document), put the whole file in one fenced code block and label it: the info line right after the three backticks must start with artifact:name= followed by a filename with the right extension. Example:\n\n```artifact:name=index.html\n<!DOCTYPE html>\n<html>...full file...\n</html>\n```\n\nOne labelled block per file, with the full file contents inside and no placeholders, and no language word before the label. Do not use it for short snippets.';
    const PROJECT_FILE_TOOL = { type: 'function', function: { name: 'read_project_file', description: 'Read the full text contents of one file from the active project. Use this whenever you need to look inside a file the user added to the project.', parameters: { type: 'object', properties: { name: { type: 'string', description: 'The exact file name, e.g. notes.md' } }, required: ['name'] } } };
    const WEB_SEARCH_TOOL = { type: 'function', function: { name: 'web_search', description: 'Search the web. Returns short text snippets with source URLs. Use this whenever the answer may depend on recent events, current facts, or anything outside your own knowledge.', parameters: { type: 'object', properties: { query: { type: 'string', description: 'The search query' } }, required: ['query'] } } };

    const GLOBE_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.6 2.7 4 5.8 4 9s-1.4 6.3-4 9c-2.6-2.7-4-5.8-4-9s1.4-6.3 4-9z"/></svg>';
    function hostOf(u) { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return ''; } }

    function webSearchRow(q, domain) {
        const row = d.createElement(domain ? 'a' : 'div');
        row.className = 'web-search-row';
        row.title = domain || q;
        if (domain) {
            row.href = 'https://' + domain;
            row.target = '_blank';
            row.rel = 'noopener noreferrer';
        }
        const img = d.createElement('img');
        img.src = 'https://icons.duckduckgo.com/ip3/' + domain + '.ico';
        img.alt = '';
        img.addEventListener('error', () => {
            const fb = d.createElement('span');
            fb.className = 'web-search-fallback';
            fb.innerHTML = GLOBE_SVG;
            img.replaceWith(fb);
        });
        const label = d.createElement('span');
        label.textContent = q;
        row.appendChild(img);
        row.appendChild(label);
        return row;
    }

    function webSearchBox(q, domain) {
        const box = d.createElement('div');
        box.className = 'web-search-box';
        const head = d.createElement('button');
        head.type = 'button';
        head.className = 'web-search-head';
        head.title = q;
        head.innerHTML = GLOBE_SVG + '<span>Searching the web</span>' + THINK_CHEV;
        const list = d.createElement('div');
        list.className = 'web-search-list';
        list.hidden = true;
        head.addEventListener('click', () => {
            list.hidden = !list.hidden;
            head.classList.toggle('open', !list.hidden);
        });
        list.appendChild(webSearchRow(q, domain));
        box.appendChild(head);
        box.appendChild(list);
        return box;
    }

    function renderTrace(el, text) {
        el.textContent = '';
        const parts = String(text).split(/\[\[WEB\]\]([\s\S]*?)\[\[\/WEB\]\]/);
        parts.forEach((part, i) => {
            if (i % 2 === 1) {
                const sep = part.indexOf('::');
                const q = sep === -1 ? part : part.slice(0, sep);
                const domain = sep === -1 ? '' : part.slice(sep + 2);
                el.appendChild(webSearchBox(q, domain));
            } else if (part) {
                const prevBox = el.lastElementChild && el.lastElementChild.classList.contains('web-search-box');
                if (prevBox && !part.trim()) return;
                const span = d.createElement('span');
                span.textContent = part;
                el.appendChild(span);
            }
        });
    }

    async function doWebSearch(query) {
        const enc = encodeURIComponent(query || '');
        const out = [];
        let braveDomain = '';
        if (sBrave) {
            try {
                const br = await fetch('https://api.search.brave.com/res/v1/web/search?q=' + enc + '&count=5', { headers: { 'Accept': 'application/json', 'X-Subscription-Token': sBrave } });
                if (br.ok) {
                    const bj = await br.json();
                    ((bj.web && bj.web.results) || []).slice(0, 5).forEach(x => {
                        if (!braveDomain && x.url) braveDomain = hostOf(x.url);
                        if (out.length < 10) out.push('- ' + (x.title || '') + ' - ' + (x.description || '') + ' (source: ' + (x.url || '') + ')');
                    });
                }
            } catch { }
        }
        const ddg = fetch('https://api.duckduckgo.com/?q=' + enc + '&format=json&no_html=1&skip_disambig=1').then(r => r.json()).catch(() => null);
        const wiki = fetch('https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=' + enc + '&format=json&origin=*&srlimit=5').then(r => r.json()).catch(() => null);
        const [dg, wk] = await Promise.all([ddg, wiki]);
        if (dg) {
            if (dg.AbstractText) out.push('DuckDuckGo: ' + dg.AbstractText + (dg.AbstractURL ? ' (source: ' + dg.AbstractURL + ')' : ''));
            const walk = ts => (ts || []).forEach(t => {
                if (t.Topics) walk(t.Topics);
                else if (t.Text && t.FirstURL && out.length < 8) out.push('- ' + t.Text + ' (source: ' + t.FirstURL + ')');
            });
            walk(dg.RelatedTopics);
        }
        if (wk && wk.query && wk.query.search) {
            wk.query.search.forEach(x => {
                if (out.length < 10) out.push('- Wikipedia: ' + x.title + ' - ' + String(x.snippet || '').replace(/<[^>]+>/g, '') + ' (source: https://en.wikipedia.org/?curid=' + x.pageid + ')');
            });
        }
        let domain = 'en.wikipedia.org';
        if (braveDomain) domain = braveDomain;
        else if (dg && dg.AbstractURL) domain = hostOf(dg.AbstractURL);
        else if (dg && dg.RelatedTopics && dg.RelatedTopics.length && dg.RelatedTopics[0].FirstURL) domain = hostOf(dg.RelatedTopics[0].FirstURL);
        return {
            domain: domain,
            content: out.length ? ('Web search results for "' + query + '":' + String.fromCharCode(10) + out.join(String.fromCharCode(10))) : ('No results found for "' + query + '".')
        };
    }

    function loadArts() { try { return JSON.parse(localStorage.getItem(ARTIFACTS_KEY)) || []; } catch { return []; } }
    function saveArts(list) { localStorage.setItem(ARTIFACTS_KEY, JSON.stringify(list)); }

    function parseArtifacts(reply) {
        const found = [];
        let m;
        const reTag = /```[ \t]*(?:[a-zA-Z0-9+#._-]+[ \t]+)?artifact:name=([^\n\r]+)[ \t]*\r?\n([\s\S]*?)```/g;
        while ((m = reTag.exec(reply)) !== null) found.push({ name: m[1].trim(), content: m[2], start: m.index, end: m.index + m[0].length });
        const reInner = /```[ \t]*[a-zA-Z0-9+#._-]*[ \t]*\r?\nartifact:name=([^\n\r]+)[ \t]*\r?\n([\s\S]*?)```/g;
        while ((m = reInner.exec(reply)) !== null) found.push({ name: m[1].trim(), content: m[2], start: m.index, end: m.index + m[0].length });
        if (!found.length) {
            const reHtml = /```[ \t]*[a-zA-Z0-9+#._-]*[ \t]*\r?\n(<!DOCTYPE\s*html[\s\S]*?)```/gi;
            while ((m = reHtml.exec(reply)) !== null) {
                const t = m[1].match(/<title>([^<]*)<\/title>/i);
                found.push({ name: ((t && t[1].trim()) || 'page') + '.html', content: m[1], start: m.index, end: m.index + m[0].length });
            }
        }
        return found;
    }

    function extractArtifacts(reply) {
        parseArtifacts(reply).forEach((a, i) => {
            if (!a.name || !a.content.trim()) return;
            const list = loadArts();
            const existing = list.find(x => x.name === a.name);
            if (existing) { existing.content = a.content; existing.ts = Date.now(); }
            else list.push({ id: Date.now() + i, name: a.name, content: a.content, ts: Date.now() });
            saveArts(list);
        });
    }

    function artifactSegments(reply) {
        const found = parseArtifacts(reply).filter(a => a.name && a.content.trim()).sort((a, b) => a.start - b.start);
        if (!found.length) return null;
        const segs = [];
        let pos = 0;
        found.forEach(a => {
            if (a.start > pos) segs.push({ text: reply.slice(pos, a.start) });
            segs.push({ artifact: { name: a.name, content: a.content } });
            pos = a.end;
        });
        if (pos < reply.length) segs.push({ text: reply.slice(pos) });
        return segs;
    }

    function isHtmlArtifact(a) {
        return /\.(html?|svg)$/i.test(a.name) || /^\s*(<!DOCTYPE\s*html|<html[\s>])/i.test(a.content);
    }

    function isMdArtifact(a) {
        return /\.(md|markdown)$/i.test(a.name);
    }

    function renderArtifacts() {
        const list = loadArts();
        const grid = get('artifact-list');
        grid.innerHTML = '';
        get('artifacts-empty').hidden = list.length > 0;
        list.forEach(a => grid.appendChild(artifactTile(a)));
    }

    function artifactTile(a) {
        const tile = d.createElement('div');
        tile.className = 'artifact-tile';
        const thumb = d.createElement('div');
        thumb.className = 'artifact-thumb';
        if (isHtmlArtifact(a)) {
            const frame = d.createElement('iframe');
            frame.setAttribute('sandbox', '');
            frame.setAttribute('scrolling', 'no');
            frame.title = a.name;
            frame.srcdoc = a.content;
            thumb.appendChild(frame);
        } else if (isMdArtifact(a)) {
            const rendered = d.createElement('div');
            rendered.className = 'artifact-thumb-md';
            renderMarkdown(rendered, a.content);
            thumb.appendChild(rendered);
        } else {
            const pre = d.createElement('pre');
            pre.textContent = a.content;
            thumb.appendChild(pre);
        }
        const info = d.createElement('div');
        info.className = 'artifact-tile-info';
        const name = d.createElement('span');
        name.className = 'artifact-tile-name';
        name.textContent = a.name;
        name.title = a.name;
        const ext = (a.name.split('.').pop() || '').toLowerCase();
        const meta = d.createElement('span');
        meta.className = 'artifact-tile-meta';
        meta.textContent = ext ? ext.toUpperCase() : 'FILE';
        info.appendChild(name); info.appendChild(meta);
        const actions = d.createElement('div');
        actions.className = 'artifact-tile-actions';
        const dl = d.createElement('button');
        dl.type = 'button'; dl.className = 'icon-btn tile-btn'; dl.title = 'Download';
        dl.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>';
        dl.addEventListener('click', e => { e.stopPropagation(); downloadArtifact(a.name, a.content); });
        const del = d.createElement('button');
        del.type = 'button'; del.className = 'icon-btn tile-btn'; del.title = 'Delete';
        del.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>';
        del.addEventListener('click', async e => {
            e.stopPropagation();
            if (!(await askConfirm('Delete this artifact?'))) return;
            saveArts(loadArts().filter(x => x.id !== a.id));
            renderArtifacts();
        });
        actions.appendChild(dl); actions.appendChild(del);
        tile.appendChild(thumb); tile.appendChild(info); tile.appendChild(actions);
        tile.addEventListener('click', () => openArtifactModal({ name: a.name, content: a.content }));
        return tile;
    }

    let modalArtifact = null;
    function openArtifactModal(a) {
        modalArtifact = a;
        get('artifact-modal-title').textContent = a.name;
        get('artifact-modal-preview-btn').classList.add('active');
        get('artifact-modal-raw-btn').classList.remove('active');
        setArtifactModalMode('preview');
        const modal = get('artifact-modal');
        modal.classList.remove('closing');
        modal.style.display = 'flex';
    }
    function closeArtifactModal() {
        const modal = get('artifact-modal');
        if (modal.style.display === 'none' || modal.classList.contains('closing')) return;
        modal.classList.add('closing');
        setTimeout(() => {
            modal.classList.remove('closing');
            modal.style.display = 'none';
            get('artifact-modal-frame').removeAttribute('srcdoc');
            modalArtifact = null;
        }, 200);
    }
    function setArtifactModalMode(mode) {
        if (!modalArtifact) return;
        get('artifact-modal-preview-btn').classList.toggle('active', mode === 'preview');
        get('artifact-modal-raw-btn').classList.toggle('active', mode === 'raw');
        const isHtml = isHtmlArtifact(modalArtifact);
        const raw = get('artifact-modal-raw'), rendered = get('artifact-modal-rendered'), frame = get('artifact-modal-frame');
        raw.textContent = modalArtifact.content;
        if (mode === 'raw') { raw.hidden = false; rendered.hidden = true; frame.hidden = true; return; }
        raw.hidden = true;
        if (isHtml) {
            rendered.hidden = true;
            frame.setAttribute('sandbox', 'allow-scripts allow-forms allow-popups');
            frame.srcdoc = modalArtifact.content;
            frame.hidden = false;
        } else {
            frame.hidden = true;
            rendered.hidden = false;
            renderMarkdown(rendered, modalArtifact.content);
        }
    }
    get('artifact-modal-preview-btn').addEventListener('click', () => setArtifactModalMode('preview'));
    get('artifact-modal-raw-btn').addEventListener('click', () => setArtifactModalMode('raw'));
    get('artifact-modal-close-btn').addEventListener('click', closeArtifactModal);
    get('artifact-modal-download-btn').addEventListener('click', () => {
        if (modalArtifact) downloadArtifact(modalArtifact.name, modalArtifact.content);
    });

    get('artifacts-nav-btn').addEventListener('click', () => { renderArtifacts(); showView('artifacts'); });

    function downloadArtifact(name, content) {
        const blob = new Blob([content], { type: 'text/plain' });
        const a = d.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = name;
        d.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    }

    function artifactCard(name, content) {
        const card = d.createElement('div'); card.className = 'artifact-card';
        card.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>';
        const info = d.createElement('span'); info.className = 'artifact-card-info';
        const nm = d.createElement('span'); nm.className = 'artifact-card-name'; nm.textContent = name;
        const ext = (name.split('.').pop() || '').toLowerCase();
        const sub = d.createElement('span'); sub.className = 'artifact-card-sub'; sub.textContent = 'Document - ' + (ext ? ext.toUpperCase() : 'FILE');
        info.appendChild(nm); info.appendChild(sub);
        const btn = d.createElement('button'); btn.type = 'button'; btn.className = 'artifact-card-btn'; btn.textContent = 'Download';
        btn.addEventListener('click', e => { e.stopPropagation(); downloadArtifact(name, content); });
        card.appendChild(info); card.appendChild(btn);
        card.addEventListener('click', () => openArtifactPanel({ name: name, content: content }));
        return card;
    }

    let panelArtifact = null;
    const PANEL_MAX = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M8 3H5a2 2 0 0 0-2 2v3M16 3h3a2 2 0 0 1 2 2v3M8 21H5a2 2 0 0 1-2-2v-3M16 21h3a2 2 0 0 0 2-2v-3"/></svg>';
    const PANEL_MIN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M8 3v3a2 2 0 0 1-2 2H3M21 8h-3a2 2 0 0 1-2-2V3M3 16h3a2 2 0 0 1 2 2v3M16 21v-3a2 2 0 0 1 2-2h3"/></svg>';
    function openArtifactPanel(a) {
        panelArtifact = a;
        get('panel-title').textContent = a.name;
        get('panel-preview-btn').classList.add('active');
        get('panel-raw-btn').classList.remove('active');
        setPanelMode('preview');
        const panel = get('artifact-panel');
        panel.classList.remove('fs');
        d.body.classList.remove('panel-fs');
        get('panel-full-btn').innerHTML = PANEL_MAX;
        get('panel-full-btn').title = 'Full screen';
        panel.hidden = false;
        d.body.classList.add('panel-open');
    }
    function closeArtifactPanel() {
        panelArtifact = null;
        get('artifact-panel').hidden = true;
        get('panel-frame').removeAttribute('srcdoc');
        d.body.classList.remove('panel-open');
    }
    function setPanelMode(mode) {
        if (!panelArtifact) return;
        get('panel-preview-btn').classList.toggle('active', mode === 'preview');
        get('panel-raw-btn').classList.toggle('active', mode === 'raw');
        const isHtml = /\.(html?|svg)$/i.test(panelArtifact.name) || /^\s*(<!DOCTYPE\s*html|<html[\s>])/i.test(panelArtifact.content);
        const raw = get('panel-raw'), rendered = get('panel-rendered'), frame = get('panel-frame');
        raw.textContent = panelArtifact.content;
        if (mode === 'raw') { raw.hidden = false; rendered.hidden = true; frame.hidden = true; return; }
        raw.hidden = true;
        if (isHtml) {
            rendered.hidden = true;
            frame.setAttribute('sandbox', 'allow-scripts allow-forms allow-popups');
            frame.srcdoc = panelArtifact.content;
            frame.hidden = false;
        } else {
            frame.hidden = true;
            rendered.hidden = false;
            renderMarkdown(rendered, panelArtifact.content);
        }
    }
    get('panel-preview-btn').addEventListener('click', () => setPanelMode('preview'));
    get('panel-raw-btn').addEventListener('click', () => setPanelMode('raw'));
    get('panel-full-btn').addEventListener('click', () => {
        const panel = get('artifact-panel');
        const on = panel.classList.toggle('fs');
        panel.style.width = '';
        d.body.classList.toggle('panel-fs', on);
        get('panel-full-btn').innerHTML = on ? PANEL_MIN : PANEL_MAX;
        get('panel-full-btn').title = on ? 'Exit full screen' : 'Full screen';
    });
    get('panel-sidebar-btn').addEventListener('click', toggleSidebar);
    const panelResizer = get('panel-resizer');
    let panelDrag = false;
    panelResizer.addEventListener('mousedown', e => { e.preventDefault(); panelDrag = true; });
    d.addEventListener('mousemove', e => {
        if (!panelDrag || !panelArtifact) return;
        const panel = get('artifact-panel');
        if (panel.classList.contains('fs')) {
            panel.classList.remove('fs');
            d.body.classList.remove('panel-fs');
            get('panel-full-btn').innerHTML = PANEL_MAX;
            get('panel-full-btn').title = 'Full screen';
        }
        const rect = panel.parentElement.getBoundingClientRect();
        const width = Math.min(Math.max(rect.right - e.clientX, 380), rect.width);
        panel.style.width = width + 'px';
    });
    d.addEventListener('mouseup', () => { panelDrag = false; });

    const askBtn = get('ask-mandela-btn');
    const hideAskBtn = () => { askBtn.hidden = true; };
    d.addEventListener('mouseup', e => {
        if (askBtn.contains(e.target)) return;
        setTimeout(() => {
            const panel = get('artifact-panel');
            const sel = window.getSelection();
            if (panel.hidden || !sel || sel.isCollapsed || sel.toString().trim().length < 2 || !get('artifact-panel-body').contains(sel.anchorNode)) { hideAskBtn(); return; }
            const rect = sel.getRangeAt(0).getBoundingClientRect();
            askBtn.hidden = false;
            askBtn.style.left = Math.max(8, Math.min(rect.left + rect.width / 2 - 60, window.innerWidth - 136)) + 'px';
            askBtn.style.top = (rect.bottom + 6) + 'px';
        }, 0);
    });
    get('artifact-panel-body').addEventListener('scroll', hideAskBtn);
    askBtn.addEventListener('click', () => {
        const sel = (window.getSelection() || { toString: () => '' }).toString().trim();
        hideAskBtn();
        if (!sel) return;
        const name = panelArtifact ? panelArtifact.name : '';
        const quote = sel.length > 300 ? sel.slice(0, 300) + '...' : sel;
        chatInput.value = 'Regarding "' + quote + '"' + (name ? ' (from ' + name + ')' : '') + ': ';
        chatInput.focus();
        updateSendState();
    });
    get('panel-close-btn').addEventListener('click', closeArtifactPanel);

    function loadProjects() { try { return JSON.parse(localStorage.getItem(PROJECTS_KEY)) || []; } catch { return []; } }
    function saveProjects(list) { localStorage.setItem(PROJECTS_KEY, JSON.stringify(list)); }
    function chatProject() {
        const c = currentId !== null ? loadChats().find(c => c.id === currentId) : null;
        const pid = c ? c.projectId : currentChatProjectId;
        return pid ? loadProjects().find(p => p.id === pid) || null : null;
    }

    let currentProjectId = null;
    let currentChatProjectId = null;

    function fileText(f) {
        try {
            const txt = new TextDecoder().decode(Uint8Array.from(atob(f.data), c => c.charCodeAt(0)));
            const ctrl = (txt.match(/[\u0000-\u0008\u000E-\u001F]/g) || []).length;
            return ctrl / Math.max(txt.length, 1) > 0.05 ? '[binary file: ' + f.name + ']' : txt;
        } catch { return '[unreadable file: ' + f.name + ']'; }
    }

    function systemPrompt() {
        let s = sSys ? sSys : 'Answer at length. Give detailed, thorough, multi-paragraph responses.';
        if (sInstruct) s += '\n\n' + sInstruct;
        const proj = chatProject();
        if (proj) {
            if (proj.instructions) s += '\n\n' + proj.instructions;
            if (proj.files && proj.files.length) s += '\n\nFiles in this project: ' + proj.files.map(f => f.name).join(', ') + '.';
        }
        return s + '\n\n' + ARTIFACT_RULE;
    }

    function renderProjectList() {
        const list = loadProjects();
        if (currentProjectId !== null && !list.find(p => p.id === currentProjectId)) currentProjectId = null;
        return list;
    }

    function renderProjectFiles(p) {
        const wrap = get('project-file-list');
        wrap.innerHTML = '';
        p.files.forEach(f => {
            const row = d.createElement('span');
            row.className = 'project-file';
            const nm = d.createElement('span');
            nm.textContent = f.name + ' (' + f.size + ' bytes)';
            const x = d.createElement('button');
            x.type = 'button'; x.className = 'file-x'; x.title = 'Remove file';
            x.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>';
            x.addEventListener('click', () => {
                const list = loadProjects();
                const q = list.find(q => q.id === currentProjectId);
                if (!q) return;
                q.files = q.files.filter(y => y.name !== f.name);
                saveProjects(list);
                renderProjectFiles(q);
            });
            row.appendChild(nm); row.appendChild(x);
            wrap.appendChild(row);
        });
    }

    const PROJECTS_CLOSED_KEY = 'm-ui-projects-closed';
    const FOLDER_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></svg>';
    const GROUP_CHEV_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg>';

    function closedProjects() {
        try { return new Set(JSON.parse(localStorage.getItem(PROJECTS_CLOSED_KEY)) || []); } catch { return new Set(); }
    }

    function renderSidebarProjects() {
        const list = loadProjects();
        const wrap = get('sidebar-project-list');
        wrap.replaceChildren();
        if (list.length === 0) {
            const empty = d.createElement('p');
            empty.className = 'sidebar-empty';
            empty.textContent = 'No projects yet';
            wrap.appendChild(empty);
            return;
        }
        const chats = loadChats();
        const closed = closedProjects();
        list.forEach(p => {
            const group = d.createElement('div');
            group.className = 'project-group';
            group.dataset.id = p.id;
            const row = d.createElement('div');
            row.className = 'project-group-row' + (p.id === currentProjectId ? ' active' : '');
            row.addEventListener('contextmenu', e => {
                if (e.target.tagName === 'INPUT') return;
                e.preventDefault();
                openProjectMenu(e.clientX, e.clientY, p.id);
            });
            const nameBtn = d.createElement('button');
            nameBtn.type = 'button';
            nameBtn.className = 'project-group-name';
            nameBtn.innerHTML = FOLDER_SVG;
            const label = d.createElement('span');
            label.textContent = p.name;
            nameBtn.appendChild(label);
            nameBtn.addEventListener('click', () => { currentProjectId = p.id; renderProjects(); showView('projects'); });
            const chev = d.createElement('button');
            chev.type = 'button';
            chev.className = 'icon-btn side-chevron-btn';
            chev.innerHTML = GROUP_CHEV_SVG;
            const isOpen = !closed.has(p.id);
            chev.title = isOpen ? 'Collapse chats' : 'Expand chats';
            chev.setAttribute('aria-expanded', String(isOpen));
            if (!isOpen) chev.classList.add('collapsed');
            const chatsBox = d.createElement('div');
            chatsBox.className = 'project-group-chats';
            chatsBox.hidden = !isOpen;
            chev.addEventListener('click', () => {
                const nowOpen = chatsBox.hidden;
                chatsBox.hidden = !nowOpen;
                chev.classList.toggle('collapsed', !nowOpen);
                chev.setAttribute('aria-expanded', String(nowOpen));
                chev.title = nowOpen ? 'Collapse chats' : 'Expand chats';
                const set = closedProjects();
                if (nowOpen) set.delete(p.id); else set.add(p.id);
                localStorage.setItem(PROJECTS_CLOSED_KEY, JSON.stringify([...set]));
            });
            chats.filter(c => c.projectId === p.id).forEach(c => {
                const pill = d.createElement('span');
                pill.className = 'chat-item' + (c.id === currentId ? ' active' : '');
                pill.textContent = c.title;
                pill.dataset.id = c.id;
                pill.addEventListener('click', () => openChat(c.id));
                pill.addEventListener('contextmenu', e => {
                    if (e.target.tagName === 'INPUT') return;
                    e.preventDefault();
                    openChatMenu(e.clientX, e.clientY, c.id);
                });
                chatsBox.appendChild(pill);
            });
            row.appendChild(nameBtn);
            row.appendChild(chev);
            group.appendChild(row);
            group.appendChild(chatsBox);
            wrap.appendChild(group);
        });
    }

    renderSidebarProjects();

    function renderProjects() {
        const list = renderProjectList();
        renderSidebarProjects();
        const sel = list.find(p => p.id === currentProjectId) || null;
        get('project-create').hidden = !!sel;
        get('project-editor').hidden = !sel;
        get('project-input-area').hidden = !sel;
        get('project-chat-input').placeholder = sel ? "Start chatting in '" + sel.name + "'..." : 'Start chatting...';
        get('project-instructions-hint').hidden = !!(sel && sel.instructions);
        if (!sel) return;
        get('project-name').value = sel.name;
        get('project-instructions').value = sel.instructions || '';
        renderProjectFiles(sel);
    }

    get('projects-nav-btn').addEventListener('click', () => { renderProjects(); showView('projects'); });

    function createProjectFromInput() {
        const name = get('project-create-name').value.trim() || 'Untitled project';
        const list = loadProjects();
        const p = { id: Date.now(), name: name, instructions: '', files: [], active: false };
        list.push(p);
        saveProjects(list);
        get('project-create-name').value = '';
        currentProjectId = p.id;
        renderProjects();
    }
    get('project-create-btn').addEventListener('click', createProjectFromInput);
    get('project-create-name').addEventListener('keydown', e => { if (e.key === 'Enter') createProjectFromInput(); });

    get('sidebar-new-project').addEventListener('click', () => {
        currentProjectId = null;
        renderProjects();
        showView('projects');
    });

    get('project-name').addEventListener('input', () => {
        if (currentProjectId === null) return;
        const list = loadProjects();
        const p = list.find(p => p.id === currentProjectId);
        if (!p) return;
        p.name = get('project-name').value.trim() || 'Untitled project';
        saveProjects(list);
        renderSidebarProjects();
    });

    get('project-instructions').addEventListener('input', () => {
        if (currentProjectId === null) return;
        const list = loadProjects();
        const p = list.find(p => p.id === currentProjectId);
        if (!p) return;
        p.instructions = get('project-instructions').value;
        saveProjects(list);
    });


    function startProjectChat() {
        const txt = get('project-chat-input').value.trim();
        if (!txt || currentProjectId === null) return;
        get('project-chat-input').value = '';
        currentId = null;
        currentChatProjectId = currentProjectId;
        currentMsgs = [];
        messagesArea.querySelectorAll('.message').forEach(m => m.remove());
        showGreeting();
        showView('chat');
        chatInput.value = txt;
        chatInput.focus();
        updateSendState();
        handleMsg();
    }
    get('project-chat-go').addEventListener('click', startProjectChat);
    get('project-chat-input').addEventListener('keydown', e => { if (e.key === 'Enter') startProjectChat(); });

    get('project-instructions-toggle').addEventListener('click', () => {
        const ta = get('project-instructions');
        ta.hidden = !ta.hidden;
        if (!ta.hidden) ta.focus();
    });

    get('project-files-add').addEventListener('click', e => { e.stopPropagation(); get('project-file-input').click(); });


    get('project-composer-add').addEventListener('click', e => { e.stopPropagation(); get('project-file-input').click(); });

    const projectFileInput = get('project-file-input');
    get('project-drop').addEventListener('click', () => projectFileInput.click());
    projectFileInput.addEventListener('change', function() { addProjectFiles(this.files); this.value = ''; });
    get('project-drop').addEventListener('dragover', e => { e.preventDefault(); get('project-drop').classList.add('dragover'); });
    get('project-drop').addEventListener('dragleave', () => get('project-drop').classList.remove('dragover'));
    get('project-drop').addEventListener('drop', e => { e.preventDefault(); get('project-drop').classList.remove('dragover'); addProjectFiles(e.dataTransfer.files); });

    function addProjectFiles(fileList) {
        if (currentProjectId === null || !fileList || !fileList.length) return;
        const items = Array.from(fileList);
        Promise.all(items.map(f => new Promise(res => {
            const rd = new FileReader();
            rd.onload = e => res({ name: f.name, size: f.size, type: f.type, data: String(e.target.result).split(',')[1] || '' });
            rd.onerror = () => res(null);
            rd.readAsDataURL(f);
        }))).then(arr => {
            const list = loadProjects();
            const p = list.find(p => p.id === currentProjectId);
            if (!p) return;
            arr.forEach(it => {
                if (!it) return;
                const ex = p.files.find(f => f.name === it.name);
                if (ex) { ex.size = it.size; ex.type = it.type; ex.data = it.data; }
                else p.files.push(it);
            });
            saveProjects(list);
            renderProjectFiles(p);
        });
    }

    // 6. API LOGIC
    function copyText(text, btn) {
        const orig = btn.innerHTML;
        const done = () => { btn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6L9 17l-5-5"/></svg>'; btn.title = 'Copied'; setTimeout(() => { btn.innerHTML = orig; btn.title = 'Copy'; }, 1200); };
        if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(text).then(done, () => {});
        } else {
            const ta = d.createElement('textarea');
            ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
            d.body.appendChild(ta); ta.select();
            try { d.execCommand('copy'); } catch { }
            ta.remove();
            done();
        }
    }
    function finishReply(reply, reasoning) {
        appendMsg('ai', reply, reasoning, thinkWord);
        currentMsgs.push({ role: 'ai', content: reply, reasoning: reasoning });
        saveCurrent();
        extractArtifacts(reply);
    }

    async function handleMsg() {
        const txt = chatInput.value.trim(), file = fileUpload.files[0];
        if (!txt && !file) return;
        if (busy) return;
        chatInput.value = ''; chatInput.style.height = 'auto'; updateSendState();
        
        let p = txt;
        if (file) {
            p = `File: ${file.name}\nContent:\n${await new Promise(r => { const rd = new FileReader(); rd.onload = e => r(e.target.result); rd.readAsText(file); })}\n\nQuestion: ${txt}`;
            fileUpload.value = ''; get('file-preview').style.display = 'none';
        }
        
        appendMsg('user', txt);
        currentMsgs.push({ role: 'user', content: txt });
        saveCurrent();
        await sendToAI(p);
    }

    async function sendToAI(p) {
        thinkWord = ['Mulling', 'Pondering', 'Untangling', 'Processing'][Math.floor(Math.random() * 4)];
        const ui = showThinking();
        if (!sUrl || !sKey) {
            ui.remove();
            const c = appendMsg('ai', "Error: Missing API Context. Please add your API key in Settings.");
            c.style.color = 'var(--error-color)';
            return;
        }

        busy = true;
        genAbort = new AbortController();
        setSendBusy(true);
        let fUrl = `${sUrl.trim().replace(/\/chat\/completions\/?$/, '').replace(/\/$/, '')}/chat/completions`;
        let skelDiv = null;
        const proj = chatProject();
        const sys = systemPrompt();

        let reply = '', reasoning = '';
        try {
            const history = [{ role: 'system', content: sys }, { role: 'user', content: p }];
            let attachContents = false, rounds = 0;
            let lastPaint = 0, paintedTo = 0;
            let box = null, traceEl = null, bodyEl = null, tailEl = null;
            const ensureSkeleton = () => {
                ui.remove();
                if (box) return;
                const div = d.createElement('div'), c = d.createElement('div');
                div.className = 'message ai-message'; c.className = 'message-content';
                box = c;
                bodyEl = d.createElement('div');
                tailEl = d.createElement('div');
                bodyEl.appendChild(tailEl);
                c.appendChild(bodyEl);
                div.appendChild(c); messagesArea.appendChild(div);
                skelDiv = div;
            };
            const ensureTrace = () => {
                ensureSkeleton();
                if (traceEl) return;
                const wrapEl = d.createElement('div'); wrapEl.className = 'thinking-block';
                const head = d.createElement('button'); head.type = 'button'; head.className = 'thinking-toggle glimmer'; head.innerHTML = thinkWord + ' ' + THINK_CHEV;
                traceEl = d.createElement('div'); traceEl.className = 'thinking-trace'; traceEl.hidden = true;
                head.addEventListener('click', () => { traceEl.hidden = !traceEl.hidden; head.classList.toggle('open', !traceEl.hidden); });
                wrapEl.appendChild(head); wrapEl.appendChild(traceEl);
                box.insertBefore(wrapEl, bodyEl);
            };
            const paint = (force) => {
                const now = Date.now();
                if (!force && now - lastPaint < 40) return;
                lastPaint = now;
                if (reasoning && traceEl) renderTrace(traceEl, reasoning);
                if (reply && bodyEl) {
                    const b = lastBoundary(reply, paintedTo);
                    if (b > paintedTo) {
                        const blk = d.createElement('div');
                        renderMarkdown(blk, reply.slice(paintedTo, b));
                        bodyEl.insertBefore(blk, tailEl);
                        paintedTo = b;
                    }
                    renderMarkdown(tailEl, reply.slice(paintedTo));
                }
                scrollBottom(false);
            };
            let toolsDropped = false;
            const searchedQueries = new Set();
            while (true) {
                rounds++;
                if (rounds > 6) toolsDropped = true;
                const bodyObj = { model: sModel, stream: true, messages: history };
                if (!toolsDropped) {
                    const defs = [WEB_SEARCH_TOOL];
                    if (proj && proj.files && proj.files.length && !attachContents) defs.push(PROJECT_FILE_TOOL);
                    bodyObj.tools = defs;
                }
                const res = await fetch(fUrl, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${sKey}` },
                    body: JSON.stringify(bodyObj), signal: genAbort ? genAbort.signal : undefined
                });

                if (!res.ok) {
                    if (bodyObj.tools && [400, 404, 415, 422].includes(res.status)) {
                        toolsDropped = true;
                        if (proj && proj.files && proj.files.length && !attachContents) {
                            attachContents = true;
                            history[0] = { role: 'system', content: sys + '\n\nProject file contents:\n\n' + proj.files.map(f => '--- file: ' + f.name + ' ---\n' + fileText(f)).join('\n\n') };
                        }
                        continue;
                    }
                    let err = `HTTP ${res.status}: Server Error`;
                    if (res.status === 400) err = "HTTP 400: Bad Request. Check if the model ID is correct and supported by the provider.";
                    if (res.status === 401) err = "HTTP 401: API key is invalid or missing.";
                    if (res.status === 403) err = "HTTP 403: Forbidden access to this model.";
                    if (res.status === 429) err = "HTTP 429: Rate limit exceeded.";
                    throw new Error(err);
                }
                ui.remove();

                let tcs = [];
                const ctype = res.headers.get('content-type') || '';
                if (!res.body || !ctype.includes('event-stream')) {
                    const msg = (await res.json()).choices[0].message;
                    if (msg.content) reply += msg.content;
                    const mr = msg.reasoning_content || msg.reasoning;
                    if (mr) reasoning += mr;
                    if (msg.tool_calls) tcs = msg.tool_calls.map(tc => ({ id: tc.id, name: (tc.function && tc.function.name) || '', arguments: (tc.function && tc.function.arguments) || '' }));
                } else {
                    const reader = res.body.getReader(), dec = new TextDecoder();
                    let buf = '';
                    while (true) {
                        const chunk = await reader.read();
                        if (chunk.done) break;
                        buf += dec.decode(chunk.value, { stream: true });
                        let nl;
                        while ((nl = buf.indexOf('\n')) >= 0) {
                            const line = buf.slice(0, nl).trim();
                            buf = buf.slice(nl + 1);
                            if (!line.startsWith('data:')) continue;
                            const payload = line.slice(5).trim();
                            if (payload === '[DONE]') continue;
                            try {
                                const delta = (JSON.parse(payload).choices || [{}])[0].delta || {};
                                const dr = delta.reasoning_content || delta.reasoning;
                                if (dr) { ensureTrace(); reasoning += dr; }
                                if (delta.content) { ensureSkeleton(); reply += delta.content; }
                                if (delta.tool_calls) {
                                    delta.tool_calls.forEach(tc => {
                                        const i = tc.index === undefined ? 0 : tc.index;
                                        if (!tcs[i]) tcs[i] = { id: '', name: '', arguments: '' };
                                        if (tc.id) tcs[i].id = tc.id;
                                        if (tc.function) {
                                            if (tc.function.name) tcs[i].name = tc.function.name;
                                            if (tc.function.arguments) tcs[i].arguments += tc.function.arguments;
                                        }
                                    });
                                }
                                paint(false);
                            } catch { }
                        }
                    }
                }
                tcs = tcs.filter(Boolean);
                if (tcs.length) {
                    history.push({ role: 'assistant', content: reply || null, tool_calls: tcs.map(tc => ({ id: tc.id, type: 'function', function: { name: tc.name, arguments: tc.arguments || '{}' } })) });
                    for (const tc of tcs) {
                        let args = {};
                        try { args = JSON.parse(tc.arguments || '{}'); } catch { }
                        let content;
                        if (tc.name === 'web_search') {
                            const q = typeof args.query === 'string' ? args.query : '';
                            if (q) {
                                ensureTrace();
                                const marker = '[[WEB]]' + q + '[[/WEB]]';
                                reasoning += (reasoning ? String.fromCharCode(10) : '') + marker;
                                paint(true);
                                if (searchedQueries.has(q)) content = 'You already searched for "' + q + '". Use the earlier results, or answer with what you have.';
                                else {
                                    searchedQueries.add(q);
                                    const r = await doWebSearch(q);
                                    content = r.content;
                                    const newMarker = '[[WEB]]' + q + '::' + (r.domain || '') + '[[/WEB]]';
                                    const mi = reasoning.lastIndexOf(marker);
                                    if (mi !== -1) reasoning = reasoning.slice(0, mi) + newMarker + reasoning.slice(mi + marker.length);
                                    paint(true);
                                }
                            } else content = 'No search query was provided.';
                        } else {
                            const want = typeof args.name === 'string' ? args.name : '';
                            const f = proj && proj.files ? proj.files.find(x => x.name === want) : null;
                            content = f ? fileText(f) : 'No file named "' + want + '" in this project. Available files: ' + ((proj && proj.files) ? proj.files.map(x => x.name).join(', ') : 'none');
                        }
                        history.push({ role: 'tool', tool_call_id: tc.id, content: content });
                    }
                    continue;
                }
                if (!reply && !reasoning) throw new Error('HTTP 200: Empty response from the server.');
                paint(true);
                if (skelDiv) skelDiv.remove();
                finishReply(reply, reasoning || null);
                return;
            }
        } catch (e) {
            ui.remove();
            if (e && e.name === 'AbortError') {
                if (reply || reasoning) { if (skelDiv) skelDiv.remove(); finishReply(reply, reasoning || null); }
                else appendMsg('ai', 'Generation stopped.');
                return;
            }

            if (skelDiv) skelDiv.remove();
            const c = appendMsg('ai', e.message);
            c.style.color = 'var(--error-color)';
        } finally {
            busy = false;
            genAbort = null;
            setSendBusy(false);
        }
    }

    function regenerate() {
        if (busy) return;
        while (currentMsgs.length && currentMsgs[currentMsgs.length - 1].role === 'ai') currentMsgs.pop();
        const lastUser = currentMsgs[currentMsgs.length - 1];
        if (!lastUser || lastUser.role !== 'user') return;
        saveCurrent();
        messagesArea.querySelectorAll('.message').forEach(m => m.remove());
        showGreeting();
        currentMsgs.forEach(m => appendMsg(m.role, m.content, m.reasoning));
        sendToAI(lastUser.content);
    }
});

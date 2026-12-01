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

    let sUrl = '', sKey = '', sModel = '', sName = '', sInstruct = '', aiFont = 'ovo', uiFont = 'finlandica', thinkFont = 'finlandica';
    try {
        const st = JSON.parse(localStorage.getItem(SETTINGS_KEY)) || {};
        sUrl = st.url || ''; sKey = st.key || ''; sModel = st.model || ''; sName = st.name || '';
        sInstruct = st.instructions || '';
        if (st.aiFont) aiFont = st.aiFont;
        if (st.uiFont) uiFont = st.uiFont; else if (st.uiTextFont) uiFont = 'finlandica-text';
        if (st.thinkFont) thinkFont = st.thinkFont;
        apiUrl.value = sUrl; apiKey.value = sKey; apiModel.value = sModel; nameInput.value = sName;
    } catch { }
    instructInput.value = sInstruct;
    const aiFontRadio = d.querySelector(`input[name="ai-font"][value="${aiFont}"]`);
    if (aiFontRadio) aiFontRadio.checked = true;
    const uiFontRadio = d.querySelector(`input[name="ui-font"][value="${uiFont}"]`);
    if (uiFontRadio) uiFontRadio.checked = true;
    const thinkFontRadio = d.querySelector(`input[name="think-font"][value="${thinkFont}"]`);
    if (thinkFontRadio) thinkFontRadio.checked = true;
    function applyFonts() {
        const aiMap = { fenix: "'Fenix', serif", ovo: "'Ovo', serif", 'finlandica-text': "'Finlandica Text', sans-serif" };
        const uiMap = { finlandica: "'Finlandica', sans-serif", 'finlandica-text': "'Finlandica Text', sans-serif" };
        d.documentElement.style.setProperty('--font-ai', aiMap[aiFont] || aiMap.ovo);
        d.documentElement.style.setProperty('--font-ui', uiMap[uiFont] || uiMap.finlandica);
        d.documentElement.style.setProperty('--font-think', uiMap[thinkFont] || uiMap.finlandica);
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
            
            if (isCustom) { apiUrl.value = apiModel.value = ''; }
            else if (v === 'openai') { apiUrl.value = 'https://api.openai.com/v1'; apiModel.value = 'gpt-4o-mini'; }
            else if (v === 'deepseek') { apiUrl.value = 'https://api.deepseek.com'; apiModel.value = 'deepseek-chat'; }
            else if (v === 'openrouter') { apiUrl.value = 'https://openrouter.ai/api/v1'; apiModel.value = 'openrouter/free'; }
        });
    });

    function openSettings() {
        settingsModal.classList.remove('closing');
        settingsModal.style.display = 'flex';
        startBtn.style.display = 'none';
    }

    const markDirty = () => { startBtn.style.display = 'inline-flex'; };
    [apiUrl, apiModel, apiKey, nameInput, instructInput].forEach(el => el.addEventListener('input', markDirty));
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
    get('close-settings-btn').addEventListener('click', closeSettings);    get('model-btn').addEventListener('click', openSettings);

    // Sidebar toggle
    const sidebar = d.querySelector('.sidebar');
    function toggleSidebar() {
        const hidden = sidebar.classList.toggle('hidden');
        d.body.classList.toggle('sidebar-hidden', hidden);
    }
    get('sidebar-toggle-btn').addEventListener('click', toggleSidebar);
    get('topbar-toggle-btn').addEventListener('click', toggleSidebar);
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
            const chosenFont = d.querySelector('input[name="ai-font"]:checked');
            aiFont = chosenFont ? chosenFont.value : 'ovo';
            const uiChoice = d.querySelector('input[name="ui-font"]:checked');
            uiFont = uiChoice ? uiChoice.value : 'finlandica';
            const thinkChoice = d.querySelector('input[name="think-font"]:checked');
            thinkFont = thinkChoice ? thinkChoice.value : 'finlandica';
            applyFonts();
            localStorage.setItem(SETTINGS_KEY, JSON.stringify({ url: sUrl, key: sKey, model: sModel, name: sName, instructions: sInstruct, aiFont: aiFont, uiFont: uiFont, thinkFont: thinkFont }));
            updateGreeting();
            updateModelLabel();
            startBtn.style.display = 'none';
            closeSettings();
        }
        else alert("Please provide an API Key, URL, and Model.");
    });

    function updateGreeting() {
        greetingName.textContent = sName ? `Hi, ${sName}!` : 'Hi, there!';
    }

    function updateModelLabel() {
        modelName.textContent = sModel || 'Model';
    }

    // 2. CONTROLS
    get('restart-btn').addEventListener('click', () => {
        sUrl = sKey = sModel = sName = sInstruct = ''; // Zero-Knowledge Flush
        apiKey.value = nameInput.value = instructInput.value = '';
        aiFont = 'ovo'; uiFont = 'finlandica'; thinkFont = 'finlandica';
        const defaultFontRadio = d.querySelector('input[name="ai-font"][value="ovo"]');
        if (defaultFontRadio) defaultFontRadio.checked = true;
        const defaultUiRadio = d.querySelector('input[name="ui-font"][value="finlandica"]');
        if (defaultUiRadio) defaultUiRadio.checked = true;
        const defaultThinkRadio = d.querySelector('input[name="think-font"][value="finlandica"]');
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
        closeSettings();
    });

    get('new-chat-btn').addEventListener('click', () => {
        currentId = null;
        currentMsgs = [];
        messagesArea.querySelectorAll('.message').forEach(m => m.remove());
        showGreeting();
        renderChatList();
    });

    // 3. INPUT & FILE HANDLING
    chatInput.addEventListener('input', function() { this.style.height = 'auto'; this.style.height = this.scrollHeight + 'px'; });
    chatInput.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleMsg(); } });

    attachBtn.addEventListener('click', () => fileUpload.click());
    fileUpload.addEventListener('change', function() {
        if (this.files.length > 0) { get('file-name').textContent = this.files[0].name; get('file-preview').style.display = 'inline-flex'; }
    });
    get('remove-file-btn').addEventListener('click', () => { fileUpload.value = ''; get('file-preview').style.display = 'none'; });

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

    function appendMsg(role, text, reasoning, thinkLabel) {
        const g = d.querySelector('.greeting');
        if (g && g.style.display !== 'none') { g.style.display = 'none'; }

        const div = d.createElement('div'), c = d.createElement('div');
        div.className = `message ${role}-message`; c.className = 'message-content';
        
        if (role === 'ai') {
            if (reasoning) {
                const wrap = d.createElement('div'); wrap.className = 'thinking-block';
                const head = d.createElement('button'); head.type = 'button'; head.className = 'thinking-toggle'; head.innerHTML = (thinkLabel || 'Thinking') + ' ' + THINK_CHEV;
                const trace = d.createElement('div'); trace.className = 'thinking-trace'; trace.hidden = true; trace.textContent = reasoning;
                head.addEventListener('click', () => { trace.hidden = !trace.hidden; head.classList.toggle('open', !trace.hidden); });
                wrap.appendChild(head); wrap.appendChild(trace);
                c.appendChild(wrap);
            }
            const body = d.createElement('div');
            renderMarkdown(body, text);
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
        else list.push({ id: currentId, title: title, messages: currentMsgs });
        saveChats(list);
        renderChatList();
    }

    function renderChatList() {
        chatList.innerHTML = '';
        const cur = currentId === null ? null : loadChats().find(c => c.id === currentId);
        chatTitle.textContent = cur ? cur.title : 'New chat';
        loadChats().forEach(c => {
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
        currentMsgs = chat.messages.map(m => ({ role: m.role, content: m.content, reasoning: m.reasoning }));
        messagesArea.querySelectorAll('.message').forEach(m => m.remove());
        showGreeting();
        currentMsgs.forEach(m => appendMsg(m.role, m.content, m.reasoning));
        renderChatList();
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

    let busy = false;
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

    d.addEventListener('click', closeChatMenu);
    d.addEventListener('keydown', e => {
        if (e.key === 'Escape' && !get('confirm-modal').hidden) settleConfirm(false);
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

    renderChatList();

    // 6. API LOGIC
    function copyText(text, btn) {
        const done = () => { btn.title = 'Copied'; setTimeout(() => { btn.title = 'Copy'; }, 1200); };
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
    }

    async function handleMsg() {
        const txt = chatInput.value.trim(), file = fileUpload.files[0];
        if (!txt && !file) return;
        if (busy) return;
        chatInput.value = ''; chatInput.style.height = 'auto';
        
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
            c.style.color = '#ff6b6b';
            return;
        }

        busy = true;
        let fUrl = `${sUrl.trim().replace(/\/chat\/completions\/?$/, '').replace(/\/$/, '')}/chat/completions`;
        let skelDiv = null;

        try {
            const res = await fetch(fUrl, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${sKey}` },
                body: JSON.stringify({ model: sModel, stream: true, messages: [{ role: 'system', content: sInstruct ? sInstruct : 'Answer at length. Give detailed, thorough, multi-paragraph responses.' }, { role: 'user', content: p }] })
            });

            if (!res.ok) {
                let err = `HTTP ${res.status}: Server Error`;
                if (res.status === 400) err = "HTTP 400: Bad Request. Check if the model ID is correct and supported by the provider.";
                if (res.status === 401) err = "HTTP 401: API key is invalid or missing.";
                if (res.status === 403) err = "HTTP 403: Forbidden access to this model.";
                if (res.status === 429) err = "HTTP 429: Rate limit exceeded.";
                throw new Error(err);
            }
            ui.remove();
            const ctype = res.headers.get('content-type') || '';
            if (!res.body || !ctype.includes('event-stream')) {
                const msg = (await res.json()).choices[0].message;
                finishReply(msg.content, msg.reasoning_content || msg.reasoning || null);
                return;
            }

            const reader = res.body.getReader(), dec = new TextDecoder();
            let buf = '', reply = '', reasoning = '', lastPaint = 0, paintedTo = 0;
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
                if (reasoning && traceEl) traceEl.textContent = reasoning;
                if (reply) {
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
                        paint(false);
                    } catch { }
                }
            }
            if (!reply && !reasoning) throw new Error('HTTP 200: Empty response from the server.');
            paint(true);
            if (skelDiv) skelDiv.remove();
            finishReply(reply, reasoning || null);
        } catch (e) { 
            ui.remove();
            if (skelDiv) skelDiv.remove();
            const c = appendMsg('ai', e.message);
            c.style.color = '#ff6b6b';
        } finally {
            busy = false;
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

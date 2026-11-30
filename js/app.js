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
          chatList = get('chat-list');

    const CHATS_KEY = 'm-ui-chats';

    let sUrl = '', sKey = '', sModel = '', sName = '';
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

    function openSettings() { settingsModal.style.display = 'flex'; }
    function closeSettings() { settingsModal.style.display = 'none'; }

    get('settings-btn').addEventListener('click', openSettings);
    get('close-settings-btn').addEventListener('click', closeSettings);    get('model-btn').addEventListener('click', openSettings);

    // Sidebar toggle
    const sidebar = d.querySelector('.sidebar');
    function toggleSidebar() { sidebar.classList.toggle('hidden'); }
    get('sidebar-toggle-btn').addEventListener('click', toggleSidebar);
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
            updateGreeting();
            updateModelLabel();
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
        sUrl = sKey = sModel = sName = ''; // Zero-Knowledge Flush
        apiKey.value = nameInput.value = '';
        currentId = null;
        currentMsgs = [];
        localStorage.removeItem(CHATS_KEY);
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

    function appendMsg(role, text) {
        const g = d.querySelector('.greeting');
        if (g && g.style.display !== 'none') { g.style.display = 'none'; }

        const div = d.createElement('div'), c = d.createElement('div');
        div.className = `message ${role}-message`; c.className = 'message-content';
        
        if (role === 'ai' && typeof marked !== 'undefined') {
            c.innerHTML = marked.parse(text);
            if (typeof hljs !== 'undefined') c.querySelectorAll('pre code').forEach(b => hljs.highlightElement(b));
        } else c.textContent = text;
        
        div.appendChild(c); messagesArea.appendChild(div); messagesArea.scrollTop = messagesArea.scrollHeight;
        return c;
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
        if (existing) { existing.title = title; existing.messages = currentMsgs; }
        else list.push({ id: currentId, title: title, messages: currentMsgs });
        saveChats(list);
        renderChatList();
    }

    function renderChatList() {
        chatList.innerHTML = '';
        loadChats().forEach(c => {
            const item = d.createElement('span');
            item.className = 'chat-item' + (c.id === currentId ? ' active' : '');
            item.textContent = c.title;
            item.addEventListener('click', () => openChat(c.id));
            chatList.appendChild(item);
        });
    }

    function openChat(id) {
        const chat = loadChats().find(c => c.id === id);
        if (!chat) return;
        currentId = id;
        currentMsgs = chat.messages.map(m => ({ role: m.role, content: m.content }));
        messagesArea.querySelectorAll('.message').forEach(m => m.remove());
        showGreeting();
        currentMsgs.forEach(m => appendMsg(m.role, m.content));
        renderChatList();
    }

    renderChatList();

    // 6. API LOGIC
    async function handleMsg() {
        const txt = chatInput.value.trim(), file = fileUpload.files[0];
        if (!txt && !file) return;
        chatInput.value = ''; chatInput.style.height = 'auto';
        
        let p = txt;
        if (file) {
            p = `File: ${file.name}\nContent:\n${await new Promise(r => { const rd = new FileReader(); rd.onload = e => r(e.target.result); rd.readAsText(file); })}\n\nQuestion: ${txt}`;
            fileUpload.value = ''; get('file-preview').style.display = 'none';
        }
        
        appendMsg('user', txt);
        currentMsgs.push({ role: 'user', content: txt });
        saveCurrent();
        const ui = appendMsg('ai', 'Thinking...');
        if (!sUrl || !sKey) return ui.textContent = "Error: Missing API Context. Please add your API key in Settings.";

        let fUrl = `${sUrl.trim().replace(/\/chat\/completions\/?$/, '').replace(/\/$/, '')}/chat/completions`;

        try {
            const res = await fetch(fUrl, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${sKey}` },
                body: JSON.stringify({ model: sModel, messages: [{ role: 'user', content: p }] })
            });

            if (!res.ok) {
                let err = `HTTP ${res.status}: Server Error`;
                if (res.status === 400) err = "HTTP 400: Bad Request. Check if the model ID is correct and supported by the provider.";
                if (res.status === 401) err = "HTTP 401: API key is invalid or missing.";
                if (res.status === 403) err = "HTTP 403: Forbidden access to this model.";
                if (res.status === 429) err = "HTTP 429: Rate limit exceeded.";
                throw new Error(err);
            }
            ui.parentElement.remove(); 
            const reply = (await res.json()).choices[0].message.content;
            appendMsg('ai', reply);
            currentMsgs.push({ role: 'ai', content: reply });
            saveCurrent();
        } catch (e) { 
            ui.textContent = e.message; 
            ui.style.color = '#ff6b6b'; 
        }
    }
});

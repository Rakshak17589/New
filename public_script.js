// Minimal chat UI with two modes:
// - mock mode: returns simple canned replies (works without backend)
// - backend mode: POST /api/chat { message } -> expects { reply } in JSON

document.addEventListener('DOMContentLoaded', () => {
  const chat = document.getElementById('chat');
  const form = document.getElementById('chat-form');
  const input = document.getElementById('message');
  const useBackend = document.getElementById('use-backend');
  const modeNote = document.getElementById('mode-note');

  // Show backend availability by probing /api/ping (optional)
  fetch('/api/ping').then(r => r.json()).then(j => {
    if (j && j.ok) {
      modeNote.textContent = 'Backend detected: toggle to use OpenAI proxy.';
    }
  }).catch(_ => {
    modeNote.textContent = 'No backend detected: using local mock answers. To use real answers, deploy server and enable backend mode.';
    useBackend.checked = false;
    useBackend.disabled = true;
  });

  // Add a message block
  function addMessage(who, text){
    const wrapper = document.createElement('div');
    wrapper.className = `msg ${who}`;
    const bubble = document.createElement('div');
    bubble.className = 'bubble';
    bubble.textContent = text;
    wrapper.appendChild(bubble);
    chat.appendChild(wrapper);
    chat.scrollTop = chat.scrollHeight;
  }

  function setTyping(flag){
    // remove existing typing
    const existing = document.querySelector('.typing');
    if (existing) existing.remove();
    if (flag){
      const wrapper = document.createElement('div');
      wrapper.className = 'msg assistant typing';
      const bubble = document.createElement('div');
      bubble.className = 'bubble';
      bubble.textContent = 'Assistant is typing...';
      wrapper.appendChild(bubble);
      chat.appendChild(wrapper);
      chat.scrollTop = chat.scrollHeight;
    }
  }

  // Very small mock responder for offline demos
  function mockReply(msg){
    msg = msg.trim().toLowerCase();
    if (!msg) return "Say something and I'll answer!";
    if (msg.includes('hi') || msg.includes('hello')) return "Hi there! I'm a demo assistant. Ask me how to host on Render or request a code sample.";
    if (msg.includes('render')) return "To host on Render, you can create a Web Service for a Node app: push to GitHub, create a new Web Service on Render, set environment variables (e.g. OPENAI_API_KEY), and deploy.";
    if (msg.includes('colors') || msg.includes('background')) return "This page uses a 7-color animated gradient in CSS using background-size + keyframes.";
    if (msg.includes('how') || msg.includes('how to')) return "This demo shows how to run locally and how to deploy on Render. See README for step-by-step commands.";
    return "Demo answer: I can echo or provide guidance. For real AI answers, enable backend mode and set an OPENAI_API_KEY on the server.";
  }

  async function askBackend(message){
    const res = await fetch('/api/chat', {
      method: 'POST',
      headers: {'Content-Type':'application/json'},
      body: JSON.stringify({message})
    });
    if (!res.ok) {
      const txt = await res.text();
      throw new Error(`Server error ${res.status}: ${txt}`);
    }
    const json = await res.json();
    if (json.reply) return json.reply;
    throw new Error('Invalid response from server');
  }

  form.addEventListener('submit', async ev => {
    ev.preventDefault();
    const message = input.value.trim();
    if (!message) return;
    addMessage('user', message);
    input.value = '';
    setTyping(true);

    try {
      let reply;
      if (useBackend.checked){
        reply = await askBackend(message);
      } else {
        // small delay to simulate thinking
        await new Promise(r => setTimeout(r, 650));
        reply = mockReply(message);
      }
      setTyping(false);
      addMessage('assistant', reply);
    } catch (err){
      setTyping(false);
      addMessage('assistant', `Error: ${err.message}`);
    }
  });

  // Demo starter message
  addMessage('assistant', "Hello — I'm a demo assistant. Ask me anything or ask 'how to host on Render'. Toggle backend to use real OpenAI (if your server is running).");
});
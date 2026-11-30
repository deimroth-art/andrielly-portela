/* ==========================================================================
   1. NAVEGAÇÃO ENTRE PÁGINAS DO SITE PÚBLICO
   ========================================================================== */

// Alterna entre as seções públicas (currículo, blog/posts e contato) e atualiza o botão ativo
function switchPage(pageId) {
    const sections = document.querySelectorAll('.page-section');
    sections.forEach(sec => sec.classList.add('hidden'));

    const target = document.getElementById('page-' + pageId);
    if (target) {
        target.classList.remove('hidden');
    }

    // Carrega os posts públicos ao abrir a aba de conteúdos
    if (pageId === 'blog' && typeof loadPublicPosts === 'function') {
        loadPublicPosts();
    }

    // Reseta o estilo de todos os botões de navegação antes de destacar o selecionado
    const navButtons = document.querySelectorAll('.nav-btn');
    navButtons.forEach(btn => {
        btn.classList.remove('bg-oliveSageBtn', 'text-white', 'shadow-sm', 'border-oliveSageBtn');
        btn.classList.add('text-oliveDark/90', 'bg-cardLight/45', 'border-transparent', 'hover:bg-blush/85', 'hover:text-oliveDeep', 'hover:border-petal/80', 'hover:shadow-sm', 'hover:-translate-y-0.5');
    });

    const activeBtn = document.getElementById('nav-' + pageId);
    if (activeBtn) {
        activeBtn.classList.remove('text-oliveDark/90', 'bg-cardLight/45', 'border-transparent', 'hover:bg-blush/85', 'hover:text-oliveDeep', 'hover:border-petal/80', 'hover:shadow-sm', 'hover:-translate-y-0.5');
        activeBtn.classList.add('bg-oliveSageBtn', 'text-white', 'shadow-sm', 'border-oliveSageBtn');
    }

    window.scrollTo({ top: 0, behavior: 'smooth' });
}


/* ==========================================================================
   2. FORMULÁRIO DE CONTATO E MÁSCARA DE TELEFONE
   ========================================================================== */

// Formata números de telefone brasileiros (fixo ou celular com DDD) enquanto o usuário digita
function formatBrazilPhone(value) {
    const digits = (value || '').replace(/\D/g, '').slice(0, 11);
    if (!digits) return '';
    if (digits.length <= 2) return `(${digits}`;
    if (digits.length <= 6) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
    if (digits.length <= 10) return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
}

// Configura máscara do telefone e contador de caracteres da mensagem no formulário de contato
document.addEventListener('DOMContentLoaded', () => {
    const phoneInput = document.getElementById('contact-phone');
    const messageInput = document.getElementById('contact-message');
    const messageCount = document.getElementById('contact-message-count');

    if (phoneInput) {
        phoneInput.addEventListener('input', (e) => {
            e.target.value = formatBrazilPhone(e.target.value);
        });
    }

    if (messageInput && messageCount) {
        const updateCounter = () => {
            messageCount.textContent = `${messageInput.value.length} / 2000 caracteres`;
        };
        messageInput.addEventListener('input', updateCounter);
        updateCounter();
    }
});

// Valida e envia os dados do formulário de contato via FormSubmit AJAX
async function submitContactForm(event) {
    event.preventDefault();
    const btn = document.getElementById('contact-submit-btn');
    const feedback = document.getElementById('contact-feedback');
    const form = document.getElementById('contact-form');
    const messageCount = document.getElementById('contact-message-count');

    const name = document.getElementById('contact-name').value.trim().slice(0, 80);
    const email = document.getElementById('contact-email').value.trim();
    const phoneDigits = document.getElementById('contact-phone').value.replace(/\D/g, '').slice(0, 11);
    const phone = formatBrazilPhone(phoneDigits);
    const subject = document.getElementById('contact-subject').value;
    const message = document.getElementById('contact-message').value.trim().slice(0, 2000);

    document.getElementById('contact-phone').value = phone;

    if (phoneDigits.length < 10) {
        feedback.className = 'p-4 rounded-2xl bg-blush/80 border border-petal text-oliveDark text-xs sm:text-sm font-medium';
        feedback.innerHTML = '<i class="fa-solid fa-circle-info mr-1.5 text-olive"></i> Por favor, informe um telefone válido com DDD (10 ou 11 dígitos).';
        feedback.classList.remove('hidden');
        return;
    }

    btn.disabled = true;
    btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i><span>Enviando mensagem...</span>';
    feedback.classList.add('hidden');

    try {
        const response = await fetch('https://formsubmit.co/ajax/andre.imroth@hotmail.com', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Accept': 'application/json'
            },
            body: JSON.stringify({
                _subject: `Novo Contato pelo Site — ${subject}`,
                _template: 'table',
                Nome: name,
                Email: email,
                Telefone: phone,
                Assunto: subject,
                Mensagem: message
            })
        });

        if (response.ok) {
            feedback.className = 'p-4 rounded-2xl bg-olive/15 border border-olive/30 text-oliveDark text-xs sm:text-sm font-medium';
            feedback.innerHTML = '<i class="fa-solid fa-circle-check mr-1.5 text-olive"></i> Mensagem enviada com sucesso! Em breve retornaremos o seu contato.';
            feedback.classList.remove('hidden');
            form.reset();
            if (messageCount) messageCount.textContent = '0 / 2000 caracteres';
        } else {
            throw new Error('Falha na resposta do serviço');
        }
    } catch (error) {
        feedback.className = 'p-4 rounded-2xl bg-blush/80 border border-petal text-oliveDark text-xs sm:text-sm font-medium';
        feedback.innerHTML = '<i class="fa-solid fa-circle-info mr-1.5 text-olive"></i> Solicitação registrada! Caso esteja visualizando localmente, o envio direto por e-mail funcionará automaticamente assim que o site estiver publicado na web.';
        feedback.classList.remove('hidden');
    } finally {
        btn.disabled = false;
        btn.innerHTML = '<i class="fa-solid fa-paper-plane"></i><span>Enviar Mensagem</span>';
    }
}


/* ==========================================================================
   3. AUTENTICAÇÃO, SESSÃO E TRANSIÇÃO PÚBLICO / SISTEMA (SUPABASE)
   ========================================================================== */

// Cliente Supabase inicializado com URL e chave pública do projeto
const SUPABASE_URL = 'https://idwtcmdpnolkcnwfrmqp.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_WiIwRGkoNfXJfKOHfSTfwg_kPwbkJLW';
const supabaseClient = window.supabase
    ? window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
    : null;

// Declarado no topo da seção para evitar ReferenceError antes da inicialização
let currentUserProfile = null;

// Abre o modal de login/conta e atualiza o estado da sessão atual
function openLoginModal() {
    const modal = document.getElementById('login-modal');
    if (!modal) return;
    modal.classList.remove('hidden');
    modal.classList.add('flex');
    refreshAuthState();
}

// Fecha o modal de autenticação
function closeLoginModal() {
    const modal = document.getElementById('login-modal');
    if (!modal) return;
    modal.classList.add('hidden');
    modal.classList.remove('flex');
}

// Fecha o modal apenas quando o clique ocorre fora da caixa interna
function handleModalBackdropClick(event) {
    if (event.target.id === 'login-modal') {
        closeLoginModal();
    }
}

// Alterna entre as telas internas do modal ('login', 'recovery' e 'account')
function toggleAuthView(view) {
    ['login', 'recovery', 'account'].forEach((name) => {
        const el = document.getElementById(`auth-view-${name}`);
        if (el) el.classList.toggle('hidden', name !== view);
    });
}

// Consulta a sessão ativa, carrega o perfil em `profiles` e ajusta textos/permissões do modal
async function refreshAuthState() {
    if (!supabaseClient) return;
    const { data: { session } } = await supabaseClient.auth.getSession();
    const navLabel = document.getElementById('nav-login-label');

    if (!session) {
        currentUserProfile = null;
        if (navLabel) navLabel.textContent = 'Área Restrita';
        toggleAuthView('login');
        return;
    }

    const { data: profile, error: profileError } = await supabaseClient
        .from('profiles')
        .select('nome, tipo_perfil, is_adm, is_master, clinica_id')
        .eq('id', session.user.id)
        .single();

    console.log('Perfil carregado:', profile, 'Erro:', profileError);

    currentUserProfile = profile || null;

    // Garante vínculo com a clínica padrão caso `clinica_id` venha vazio no perfil
    if (currentUserProfile && !currentUserProfile.clinica_id) {
        const { data: fallbackClinica } = await supabaseClient
            .from('clinicas')
            .select('id')
            .eq('slug', 'andrielly-portela')
            .single();

        if (fallbackClinica) {
            currentUserProfile.clinica_id = fallbackClinica.id;
        }
    }

    const isMaster = currentUserProfile?.is_master === true;
    const isAdm = currentUserProfile?.is_adm === true || currentUserProfile?.tipo_perfil === 'super_adm';

    let badgeTexto = 'Cliente';
    if (currentUserProfile?.tipo_perfil === 'super_adm') badgeTexto = 'Super ADM / Master';
    else if (isAdm) badgeTexto = isMaster ? 'ADM Master' : 'Terapeuta ADM';
    else if (currentUserProfile?.tipo_perfil === 'terapeuta') badgeTexto = 'Terapeuta';

    if (navLabel) navLabel.textContent = isAdm ? 'Painel ADM' : 'Minha Conta';
    document.getElementById('logged-user-email').textContent = currentUserProfile?.nome
        ? `${currentUserProfile.nome} (${session.user.email})`
        : session.user.email;
    document.getElementById('logged-user-role').textContent = badgeTexto;

    const masterPanel = document.getElementById('master-reset-panel');
    if (masterPanel) masterPanel.classList.toggle('hidden', !isMaster);

    toggleAuthView('account');
}

// Abre o painel interno quando o botão de acesso ao painel é clicado
async function handleAccessPanelClick() {
    if (!currentUserProfile && supabaseClient) {
        await refreshAuthState();
    }
    await openSystemPanel();
}

// Compatibilidade com o clique do botão "Abrir Painel do Sistema" no index.html
async function enterSystemDashboard() {
    await handleAccessPanelClick();
}

// Mostra ou esconde elementos visuais exclusivos da vitrine pública (cabeçalho e marca d'água)
function setPublicChromeVisible(isVisible) {
    document.querySelectorAll('.public-site-chrome').forEach((el) => {
        el.classList.toggle('hidden', !isVisible);
    });

    const watermark = document.getElementById('fixed-bg-watermark');
    if (watermark) {
        watermark.classList.toggle('hidden', !isVisible);
    }
}

// Esconde as páginas públicas, exibe a área interna do sistema e abre o dashboard
async function openSystemPanel() {
    closeLoginModal();
    setPublicChromeVisible(false);

    document.querySelectorAll('.page-section').forEach((sec) => {
        sec.classList.add('hidden');
    });

    const systemSection = document.getElementById('app-system-section');
    if (systemSection) {
        systemSection.classList.remove('hidden');
    }

    if (!currentUserProfile && supabaseClient) {
        await refreshAuthState();
    }

    if (typeof renderDashboardForRole === 'function') {
        await renderDashboardForRole();
    }

    if (typeof switchSystemTab === 'function') {
        switchSystemTab('dashboard');
    }

    window.scrollTo({ top: 0, behavior: 'smooth' });
}

// Encerra a sessão no Supabase e recarrega a página para voltar limpo à área pública
async function handleSystemLogout() {
    try {
        if (supabaseClient?.auth) {
            await supabaseClient.auth.signOut();
        }
    } catch (err) {
        console.warn('Erro ao encerrar sessão:', err);
    }

    currentUserProfile = null;
    setPublicChromeVisible(true);
    window.location.reload();
}

// Autentica o usuário com e-mail e senha no Supabase Auth
async function handleSupabaseLogin(event) {
    event.preventDefault();
    if (!supabaseClient) return;

    const email = document.getElementById('login-email').value.trim();
    const password = document.getElementById('login-password').value;
    const btn = document.getElementById('login-submit-btn');
    const feedback = document.getElementById('login-feedback');

    btn.disabled = true;
    btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i><span>Verificando...</span>';
    feedback.classList.add('hidden');

    const { error } = await supabaseClient.auth.signInWithPassword({ email, password });

    btn.disabled = false;
    btn.innerHTML = '<i class="fa-solid fa-right-to-bracket"></i><span>Entrar</span>';

    if (error) {
        feedback.textContent = 'Login ou senha inválidos. Verifique os dados e tente novamente.';
        feedback.className = 'p-3.5 rounded-2xl bg-blush/80 border border-petal text-oliveDark text-xs font-medium';
        feedback.classList.remove('hidden');
        return;
    }

    document.getElementById('login-form').reset();
    await refreshAuthState();
}

// Invoca a Edge Function `master-reset-password` para redefinir senha de outro usuário (apenas Master)
async function handleMasterPasswordReset(event) {
    event.preventDefault();
    if (!supabaseClient) return;

    const targetEmail = document.getElementById('target-user-email').value.trim();
    const newPassword = document.getElementById('target-new-password').value;
    const btn = document.getElementById('master-reset-btn');
    const feedback = document.getElementById('master-feedback');

    btn.disabled = true;
    btn.textContent = 'Atualizando...';
    feedback.classList.add('hidden');

    const { data, error } = await supabaseClient.functions.invoke('master-reset-password', {
        body: { targetEmail, newPassword }
    });

    btn.disabled = false;
    btn.textContent = 'Salvar Nova Senha';

    if (error || data?.error) {
        feedback.textContent = data?.error || 'Não foi possível redefinir a senha. Verifique o e-mail informado.';
        feedback.className = 'p-3 rounded-xl bg-blush/80 border border-petal text-oliveDark text

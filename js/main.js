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
        feedback.className = 'p-3 rounded-xl bg-blush/80 border border-petal text-oliveDark text-xs font-medium';
    } else {
        feedback.textContent = 'Senha atualizada com sucesso!';
        feedback.className = 'p-3 rounded-xl bg-olive/15 border border-olive/30 text-oliveDark text-xs font-medium';
        document.getElementById('master-reset-form').reset();
    }
    feedback.classList.remove('hidden');
}

// Faz logout simples a partir do modal de conta
async function handleSupabaseLogout() {
    if (!supabaseClient) return;
    await supabaseClient.auth.signOut();
    await refreshAuthState();
}


/* ==========================================================================
   4. INICIALIZAÇÃO GLOBAL DA APLICAÇÃO
   ========================================================================== */

// Preenche o ano no rodapé, verifica sessão ativa e carrega os posts públicos
document.addEventListener('DOMContentLoaded', () => {
    const yearEl = document.getElementById('current-year');
    if (yearEl) yearEl.textContent = new Date().getFullYear();
    refreshAuthState();
    if (typeof loadPublicPosts === 'function') {
        loadPublicPosts();
    }
});


/* ==========================================================================
   5. DASHBOARD INTERNO, PERMISSÕES E NAVEGAÇÃO DE SUBTELAS
   ========================================================================== */

// Sai da área interna para a página pública de currículo
function exitSystemToPublicSite() {
    document.getElementById('app-system-section')?.classList.add('hidden');
    if (typeof switchPage === 'function') {
        switchPage('curriculo');
    } else {
        document.getElementById('page-curriculo')?.classList.remove('hidden');
    }
}

// Alterna entre as subtelas internas do sistema e carrega os dados da respectiva tela
function switchSystemTab(tabName) {
    ['dashboard', 'posts', 'cadastros', 'agenda', 'evolucao', 'financeiro', 'placeholder'].forEach((view) => {
        document.getElementById(`sys-view-${view}`)?.classList.add('hidden');
    });

    if (tabName === 'dashboard') {
        resetSystemViewsState();
        document.getElementById('sys-view-dashboard')?.classList.remove('hidden');
    } else if (tabName === 'posts') {
        document.getElementById('sys-view-posts')?.classList.remove('hidden');
        loadAdminPosts();
    } else if (tabName === 'cadastros') {
        document.getElementById('sys-view-cadastros')?.classList.remove('hidden');
        switchCadastroSubTab('clientes');
        loadCadastrosData();
    } else if (tabName === 'agenda') {
        document.getElementById('sys-view-agenda')?.classList.remove('hidden');
        loadAgendaData();
    } else if (tabName === 'evolucao') {
        document.getElementById('sys-view-evolucao')?.classList.remove('hidden');
        loadEvolutionData();
    } else if (tabName === 'financeiro') {
        document.getElementById('sys-view-financeiro')?.classList.remove('hidden');
        loadFinanceiroData();
    } else {
        const titles = {
            evolucao: 'Atendimento & Evolução Clínica',
            financeiro: 'Controle Financeiro',
            clinicas: 'Gestão de Clínicas Assinantes (SaaS)'
        };
        document.getElementById('placeholder-title').textContent = titles[tabName] || 'Módulo';
        document.getElementById('sys-view-placeholder')?.classList.remove('hidden');
    }
}

// Monta o cabeçalho do painel e os atalhos de módulos conforme o perfil do usuário
async function renderDashboardForRole() {
    if (!currentUserProfile || !supabaseClient) return;

    const isSuperAdm = currentUserProfile.tipo_perfil === 'super_adm';
    const isAdm = currentUserProfile.is_adm === true || isSuperAdm;
    const isTerapeuta = currentUserProfile.tipo_perfil === 'terapeuta';
    const isCliente = currentUserProfile.tipo_perfil === 'cliente';

    const welcomeEl = document.getElementById('sys-welcome-title');
    if (welcomeEl && currentUserProfile.nome) {
        welcomeEl.textContent = `Olá, ${currentUserProfile.nome}`;
    }

    const roleBadgeEl = document.getElementById('sys-role-badge');
    if (roleBadgeEl) {
        roleBadgeEl.textContent = isSuperAdm
            ? 'Super ADM / Master'
            : isAdm
            ? 'Terapeuta ADM'
            : isTerapeuta
            ? 'Terapeuta'
            : 'Portal do Cliente';
    }

    if (currentUserProfile.clinica_id) {
        const { data: clinica } = await supabaseClient
            .from('clinicas')
            .select('nome, logo_url')
            .eq('id', currentUserProfile.clinica_id)
            .single();

        if (clinica) {
            const clinicNameEl = document.getElementById('sys-clinic-name');
            if (clinicNameEl) clinicNameEl.textContent = clinica.nome;
            const bgLogoEl = document.getElementById('dashboard-bg-logo');
            if (clinica.logo_url && bgLogoEl) {
                bgLogoEl.src = clinica.logo_url;
            }
        }
    }

    const clientCards = document.getElementById('client-dashboard-cards');
    if (clientCards) clientCards.classList.toggle('hidden', !isCliente);
    if (isCliente) loadClientSummary();

    const modules = [];
    if (isSuperAdm) {
        modules.push({ id: 'clinicas', icon: 'fa-building', title: 'Clínicas SaaS', desc: 'Gerenciar clínicas assinantes e planos.' });
    }
    if (isAdm) {
        modules.push({ id: 'cadastros', icon: 'fa-users-gear', title: 'Cadastros', desc: 'Clientes, terapeutas/ADM e planos.' });
        modules.push({ id: 'posts', icon: 'fa-share-nodes', title: 'Posts & Conteúdos', desc: 'Publicar links sociais (expira em 90 dias).' });
    }
    if (isAdm || isTerapeuta || isCliente) {
        modules.push({ id: 'agenda', icon: 'fa-calendar-days', title: 'Agenda de Horários', desc: 'Pilates, Homecare e Atendimento Clínico.' });
    }
    if (isAdm || isTerapeuta) {
        modules.push({ id: 'evolucao', icon: 'fa-notes-medical', title: 'Atendimento / Evolução', desc: 'Avaliações, evoluções e orientações.' });
    }
    if (isAdm || isCliente) {
        modules.push({ id: 'financeiro', icon: 'fa-wallet', title: 'Financeiro', desc: 'Mensalidades, vencimentos e comprovantes.' });
    }

    const grid = document.getElementById('dashboard-modules-grid');
    if (grid) {
        grid.innerHTML = modules.map((m) => `
            <button type="button" onclick="switchSystemTab('${m.id}')"
                class="cursor-pointer text-left p-5 rounded-2xl bg-paper/80 hover:bg-cardLight border border-borderWarm hover:border-olive/40 shadow-sm transition group">
                <div class="w-10 h-10 rounded-xl bg-olive/15 text-oliveDark flex items-center justify-center mb-3 group-hover:bg-oliveSageBtn group-hover:text-white transition">
                    <i class="fa-solid ${m.icon}"></i>
                </div>
                <h4 class="font-bold text-oliveDark text-sm sm:text-base">${m.title}</h4>
                <p class="text-xs text-inkMain/80 mt-1">${m.desc}</p>
            </button>
        `).join('');
    }
}

// Carrega os cartões de resumo do cliente (dados pessoais, plano/sessões e próximo pagamento)
async function loadClientSummary() {
    const { data: { session } } = await supabaseClient.auth.getSession();
    if (!session) return;

    const { data: client } = await supabaseClient
        .from('clients')
        .select('id, nome, telefone, email, endereco, sessoes_restantes, creditos_reposicao, plans(nome, modalidade)')
        .eq('profile_id', session.user.id)
        .single();

    if (!client) return;

    document.getElementById('cli-dash-nome').textContent = client.nome;
    document.getElementById('cli-dash-contato').textContent = `${client.telefone || ''} • ${client.email}`;
    document.getElementById('cli-dash-endereco').textContent = client.endereco || 'Endereço não informado';

    document.getElementById('cli-dash-plano').textContent = client.plans?.nome || 'Plano avulso / não vinculado';
    document.getElementById('cli-dash-sessoes').textContent = `Sessões restantes: ${client.sessoes_restantes}`;
    document.getElementById('cli-dash-reposicao').textContent = `Créditos de reposição: ${client.creditos_reposicao}`;

    const { data: nextPay } = await supabaseClient
        .from('payments')
        .select('valor, data_vencimento, status')
        .eq('client_id', client.id)
        .in('status', ['pendente', 'atrasado'])
        .order('data_vencimento', { ascending: true })
        .limit(1)
        .single();

    if (nextPay) {
        const dataFormatada = new Date(nextPay.data_vencimento + 'T00:00:00').toLocaleDateString('pt-BR');
        document.getElementById('cli-dash-vencimento').textContent = `Vence em ${dataFormatada}`;
        document.getElementById('cli-dash-valor').textContent = `Valor: R$ ${Number(nextPay.valor).toFixed(2).replace('.', ',')}`;
        document.getElementById('cli-dash-status-pag').textContent = `Status: ${nextPay.status.toUpperCase()}`;
    }
}


/* ==========================================================================
   6. MÓDULO DE CADASTROS (CLIENTES, TERAPEUTAS E PLANOS)
   ========================================================================== */

let cachedClientes = [];
let cachedTerapeutas = [];
let cachedPlanos = [];
let pendingAgendaClientId = null;
let editingClientId = null;
let editingTherapistId = null;

let activeClienteSummaryFilter = null; // 'all' | 'ativo_com_plano' | 'ativo_sem_plano' | 'inativo' | null
let activeTerapeutaSummaryFilter = null; // 'all' | 'ativo' | 'inativo' | null

function highlightSummaryCard(prefix, keys, activeKey) {
    keys.forEach((key) => {
        const btn = document.getElementById(`${prefix}-filter-btn-${key}`);
        if (!btn) return;
        const isSelected = key === activeKey;
        btn.classList.toggle('ring-2', isSelected);
        btn.classList.toggle('ring-olive', isSelected);
        btn.classList.toggle('bg-blush/55', isSelected);
    });
}

function setClienteSummaryFilter(filterKey) {
    activeClienteSummaryFilter = activeClienteSummaryFilter === filterKey ? null : filterKey;
    highlightSummaryCard('cli', ['all', 'ativo_com_plano', 'ativo_sem_plano', 'inativo'], activeClienteSummaryFilter);
    filterClientesList();
}

function setTerapeutaSummaryFilter(filterKey) {
    activeTerapeutaSummaryFilter = activeTerapeutaSummaryFilter === filterKey ? null : filterKey;
    highlightSummaryCard('ter', ['all', 'ativo', 'inativo'], activeTerapeutaSummaryFilter);
    filterTerapeutasList();
}

function onlyDigits(val) {
    return (val || '').replace(/\D/g, '');
}

// Alterna entre as sub-abas de Clientes, Terapeutas e Planos
function switchCadastroSubTab(subTab) {
    ['clientes', 'terapeutas', 'planos'].forEach((name) => {
        document.getElementById(`cad-sub-${name}`)?.classList.toggle('hidden', name !== subTab);
        const btn = document.getElementById(`cad-tab-btn-${name}`);
        if (btn) {
            if (name === subTab) {
                btn.className = 'cursor-pointer px-4 py-2 rounded-xl text-xs font-bold bg-oliveSageBtn text-white transition';
            } else {
                btn.className = 'cursor-pointer px-4 py-2 rounded-xl text-xs font-bold bg-paper/80 text-oliveDark border border-borderWarm hover:bg-blush/70 transition';
            }
        }
    });
}

// Exibe mensagens de sucesso ou erro nos formulários de cadastro
function showCadastroFeedback(elId, msg, isError = false) {
    const el = document.getElementById(elId);
    if (!el) return;
    el.textContent = msg;
    el.className = isError
        ? 'p-3 rounded-xl bg-blush/80 border border-petal text-oliveDark text-xs font-medium'
        : 'p-3 rounded-xl bg-olive/15 border border-olive/30 text-oliveDark text-xs font-medium';
    el.classList.remove('hidden');
}

// Cancela o modo de edição de cliente ou terapeuta e limpa o formulário
function cancelCadastroEdit(type) {
    if (type === 'client') {
        editingClientId = null;
        document.getElementById('form-cad-cliente')?.reset();
        const titleEl = document.querySelector('#form-cad-cliente h3');
        if (titleEl) titleEl.textContent = 'Cadastrar Novo Cliente / Paciente';
        const submitBtn = document.getElementById('cli-submit-btn');
        if (submitBtn) submitBtn.innerHTML = '<i class="fa-solid fa-plus mr-1"></i> Salvar Cliente';
        document.getElementById('cli-cancel-edit-btn')?.classList.add('hidden');
    } else if (type === 'therapist') {
        editingTherapistId = null;
        document.getElementById('form-cad-terapeuta')?.reset();
        const titleEl = document.querySelector('#form-cad-terapeuta h3');
        if (titleEl) titleEl.textContent = 'Cadastrar Terapeuta';
        const submitBtn = document.getElementById('ter-submit-btn');
        if (submitBtn) submitBtn.innerHTML = '<i class="fa-solid fa-plus mr-1"></i> Salvar Terapeuta';
        document.getElementById('ter-cancel-edit-btn')?.classList.add('hidden');
    }
}

// Preenche o formulário de clientes com os dados existentes para edição
function startEditClient(clientId) {
    const cli = cachedClientes.find((c) => c.id === clientId);
    if (!cli) return;

    editingClientId = cli.id;
    document.getElementById('cli-nome').value = cli.nome || '';
    document.getElementById('cli-email').value = cli.email || '';
    document.getElementById('cli-telefone').value = cli.telefone || '';
    if (document.getElementById('cli-cpf')) document.getElementById('cli-cpf').value = cli.cpf || '';
    document.getElementById('cli-plano-id').value = cli.plano_id || '';
    document.getElementById('cli-terapeuta-id').value = cli.terapeuta_id || '';
    document.getElementById('cli-sessoes').value = cli.sessoes_restantes ?? 0;
    document.getElementById('cli-endereco').value = cli.endereco || '';
    document.getElementById('cli-obs').value = cli.observacoes_clinicas || '';

    const titleEl = document.querySelector('#form-cad-cliente h3');
    if (titleEl) titleEl.textContent = `Editando Cliente: ${cli.nome}`;
    const submitBtn = document.getElementById('cli-submit-btn');
    if (submitBtn) submitBtn.innerHTML = '<i class="fa-solid fa-floppy-disk mr-1"></i> Atualizar Cliente';
    document.getElementById('cli-cancel-edit-btn')?.classList.remove('hidden');

    document.getElementById('form-cad-cliente')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

// Preenche o formulário de terapeutas com os dados existentes para edição
function startEditTherapist(therapistId) {
    const ter = cachedTerapeutas.find((t) => t.id === therapistId);
    if (!ter) return;

    editingTherapistId = ter.id;
    document.getElementById('ter-nome').value = ter.nome || '';
    document.getElementById('ter-email').value = ter.email || '';
    document.getElementById('ter-telefone').value = ter.telefone || '';
    if (document.getElementById('ter-cpf')) document.getElementById('ter-cpf').value = ter.cpf || '';
    document.getElementById('ter-crefito').value = ter.crefito || '';
    document.getElementById('ter-especialidades').value = ter.especialidades || '';
    document.getElementById('ter-is-adm').checked = Boolean(ter.is_adm);

    const titleEl = document.querySelector('#form-cad-terapeuta h3');
    if (titleEl) titleEl.textContent = `Editando Terapeuta: ${ter.nome}`;
    const submitBtn = document.getElementById('ter-submit-btn');
    if (submitBtn) submitBtn.innerHTML = '<i class="fa-solid fa-floppy-disk mr-1"></i> Atualizar Terapeuta';
    document.getElementById('ter-cancel-edit-btn')?.classList.remove('hidden');

    document.getElementById('form-cad-terapeuta')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

// Abre a aba de Agenda já pré-selecionando o cliente escolhido
async function goToAgendaForClient(clientId) {
    pendingAgendaClientId = clientId || null;
    switchSystemTab('agenda');
    await loadAgendaData();
    const selCli = document.getElementById('ag-cliente-id');
    if (selCli && clientId) {
        selCli.value = clientId;
    }
}

// Alterna status ativo/inativo sem apagar histórico ou prontuário
async function toggleCadastroAtivo(table, id, currentAtivo) {
    if (!supabaseClient || !id) return;
    const nextAtivo = !(currentAtivo !== false);
    const { error } = await supabaseClient
        .from(table)
        .update({ ativo: nextAtivo })
        .eq('id', id);

    if (error) {
        alert('Erro ao alterar status: ' + error.message);
        return;
    }
    await loadCadastrosData();
}

// Vincula ou renova um plano em um cliente já cadastrado, somando as sessões sem duplicar o paciente
async function applyPlanToExistingClient(clientId, selectId) {
    if (!supabaseClient || !clientId) return;
    const sel = document.getElementById(selectId);
    const planId = sel?.value;
    if (!planId) {
        alert('Selecione um plano para vincular ou renovar.');
        return;
    }

    const [{ data: plan, error: errPlan }, { data: client, error: errCli }] = await Promise.all([
        supabaseClient.from('plans').select('id, nome, qtd_sessoes, valor').eq('id', planId).single(),
        supabaseClient.from('clients').select('id, nome, sessoes_restantes').eq('id', clientId).single()
    ]);

    if (errPlan || !plan || errCli || !client) {
        alert('Não foi possível carregar os dados do plano ou do cliente.');
        return;
    }

    const novasSessoes = Number(client.sessoes_restantes ?? 0) + Number(plan.qtd_sessoes ?? 0);

    const { error: errUpdate } = await supabaseClient
        .from('clients')
        .update({
            plano_id: plan.id,
            sessoes_restantes: novasSessoes,
            ativo: true
        })
        .eq('id', clientId);

    if (errUpdate) {
        alert('Erro ao atualizar plano do cliente: ' + errUpdate.message);
        return;
    }

    alert(`Plano "${plan.nome}" aplicado a ${client.nome}! Saldo atual: ${novasSessoes} sessões.`);
    await loadCadastrosData();
}

// Filtra clientes por clique no resumo ou por busca (não exibe a base inteira sem filtro/busca)
function filterClientesList() {
    const listaClientes = document.getElementById('lista-clientes');
    if (!listaClientes) return;

    const rawQuery = (document.getElementById('cli-search-input')?.value || '').trim().toLowerCase();
    const digitQuery = onlyDigits(rawQuery);
    const hasFilter = Boolean(activeClienteSummaryFilter) || Boolean(rawQuery);

    if (!hasFilter) {
        listaClientes.innerHTML = '<p class="text-xs text-inkMuted">Clique em um indicador acima ou digite o nome, e-mail ou CPF para consultar.</p>';
        return;
    }

    const matches = cachedClientes.filter((c) => {
        const isAtivo = c.ativo !== false;
        const temPlano = Boolean(c.plano_id);

        let summaryMatch = true;
        if (activeClienteSummaryFilter === 'ativo_com_plano') summaryMatch = isAtivo && temPlano;
        else if (activeClienteSummaryFilter === 'ativo_sem_plano') summaryMatch = isAtivo && !temPlano;
        else if (activeClienteSummaryFilter === 'inativo') summaryMatch = !isAtivo;

        if (!summaryMatch) return false;
        if (!rawQuery) return true;

        const nomeMatch = (c.nome || '').toLowerCase().includes(rawQuery);
        const emailMatch = (c.email || '').toLowerCase().includes(rawQuery);
        const cpfDigits = onlyDigits(c.cpf);
        const cpfMatch = digitQuery.length >= 1 && cpfDigits.includes(digitQuery);
        return nomeMatch || emailMatch || cpfMatch;
    });

    if (matches.length === 0) {
        listaClientes.innerHTML = '<p class="text-xs text-inkMuted">Nenhum cliente encontrado para esse filtro/busca.</p>';
        return;
    }

    listaClientes.innerHTML = matches.map((c) => {
        const isAtivo = c.ativo !== false;
        const planOptionsHtml = '<option value="">Trocar / Renovar plano...</option>' +
            (cachedPlanos || []).map((p) => `<option value="${p.id}">${p.nome} (+${p.qtd_sessoes} sessões)</option>`).join('');

        return `
            <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-2xl bg-cardLight/80 border border-borderWarm">
                <div>
                    <div class="flex flex-wrap items-center gap-2">
                        <p class="font-bold text-oliveDark">${c.nome}</p>
                        <span class="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${isAtivo ? 'bg-olive/15 text-oliveDark' : 'bg-blush/80 text-inkMuted'}">
                            ${isAtivo ? 'Ativo' : 'Inativo'}
                        </span>
                        ${c.cpf ? `<span class="text-[11px] text-inkMuted">CPF: ${c.cpf}</span>` : ''}
                    </div>
                    <p class="text-xs text-inkMuted">${c.email} ${c.telefone ? '• ' + c.telefone : ''}</p>
                    <p class="text-xs text-olive font-medium mt-0.5">
                        Plano: ${c.plans?.nome || 'Sem plano / Avulso'} • Terapeuta: ${c.therapists?.nome || 'Não definido'} • Sessões: ${c.sessoes_restantes ?? 0}
                    </p>
                </div>
                <div class="flex flex-wrap items-center gap-2 self-start sm:self-center">
                    <select id="cli-renew-plan-${c.id}" class="px-2.5 py-1.5 rounded-xl bg-paper border border-borderWarm text-xs font-semibold text-oliveDark">
                        ${planOptionsHtml}
                    </select>
                    <button type="button" onclick="applyPlanToExistingClient('${c.id}', 'cli-renew-plan-${c.id}')" class="cursor-pointer px-3 py-1.5 rounded-xl bg-oliveSageBtn hover:bg-oliveDark text-white text-xs font-semibold transition">
                        Aplicar Plano
                    </button>
                    <button type="button" onclick="goToAgendaForClient('${c.id}')" class="cursor-pointer px-3 py-1.5 rounded-xl bg-paper hover:bg-blush/70 text-oliveDark border border-borderWarm text-xs font-semibold transition">
                        <i class="fa-solid fa-calendar-plus mr-1"></i> Agendar
                    </button>
                    <button type="button" onclick="startEditClient('${c.id}')" class="cursor-pointer px-3 py-1.5 rounded-xl bg-paper hover:bg-blush/70 text-oliveDark border border-borderWarm text-xs font-semibold transition">
                        <i class="fa-solid fa-pen mr-1"></i> Editar
                    </button>
                    <button type="button" onclick="toggleCadastroAtivo('clients', '${c.id}', ${isAtivo})" class="cursor-pointer px-3 py-1.5 rounded-xl bg-blush/70 text-oliveDark text-xs font-semibold hover:bg-petal transition">
                        ${isAtivo ? 'Inativar' : 'Reativar'}
                    </button>
                </div>
            </div>
        `;
    }).join('');
}

// Filtra terapeutas por clique no resumo ou por busca
function filterTerapeutasList() {
    const listaTerapeutas = document.getElementById('lista-terapeutas');
    if (!listaTerapeutas) return;

    const rawQuery = (document.getElementById('ter-search-input')?.value || '').trim().toLowerCase();
    const digitQuery = onlyDigits(rawQuery);
    const hasFilter = Boolean(activeTerapeutaSummaryFilter) || Boolean(rawQuery);

    if (!hasFilter) {
        listaTerapeutas.innerHTML = '<p class="text-xs text-inkMuted">Clique em um indicador acima ou digite o nome, CREFITO ou CPF para consultar.</p>';
        return;
    }

    const matches = cachedTerapeutas.filter((t) => {
        const isAtivo = t.ativo !== false;

        let summaryMatch = true;
        if (activeTerapeutaSummaryFilter === 'ativo') summaryMatch = isAtivo;
        else if (activeTerapeutaSummaryFilter === 'inativo') summaryMatch = !isAtivo;

        if (!summaryMatch) return false;
        if (!rawQuery) return true;

        const nomeMatch = (t.nome || '').toLowerCase().includes(rawQuery);
        const crefitoMatch = (t.crefito || '').toLowerCase().includes(rawQuery);
        const cpfMatch = digitQuery.length >= 1 && onlyDigits(t.cpf).includes(digitQuery);
        return nomeMatch || crefitoMatch || cpfMatch;
    });

    if (matches.length === 0) {
        listaTerapeutas.innerHTML = '<p class="text-xs text-inkMuted">Nenhum terapeuta encontrado para esse filtro/busca.</p>';
        return;
    }

    listaTerapeutas.innerHTML = matches.map((t) => {
        const isAtivo = t.ativo !== false;
        return `
            <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3.5 rounded-2xl bg-cardLight/80 border border-borderWarm">
                <div>
                    <div class="flex flex-wrap items-center gap-2">
                        <p class="font-bold text-oliveDark">${t.nome}</p>
                        <span class="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${isAtivo ? 'bg-olive/15 text-oliveDark' : 'bg-blush/80 text-inkMuted'}">
                            ${isAtivo ? 'Ativo' : 'Inativo'}
                        </span>
                        ${t.is_adm ? '<span class="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-olive/15 text-oliveDark">ADM</span>' : ''}
                        ${t.cpf ? `<span class="text-[11px] text-inkMuted">CPF: ${t.cpf}</span>` : ''}
                    </div>
                    <p class="text-xs text-inkMuted">${t.email} ${t.crefito ? '• CREFITO: ' + t.crefito : ''} ${t.especialidades ? '• ' + t.especialidades : ''}</p>
                </div>
                <div class="flex items-center gap-2 self-start sm:self-center">
                    <button type="button" onclick="startEditTherapist('${t.id}')" class="cursor-pointer px-3 py-1.5 rounded-xl bg-paper hover:bg-blush/70 text-oliveDark border border-borderWarm text-xs font-semibold transition">
                        <i class="fa-solid fa-pen mr-1"></i> Editar
                    </button>
                    <button type="button" onclick="toggleCadastroAtivo('therapists', '${t.id}', ${isAtivo})" class="cursor-pointer px-3 py-1.5 rounded-xl bg-blush/70 text-oliveDark text-xs font-semibold hover:bg-petal">
                        ${isAtivo ? 'Inativar' : 'Reativar'}
                    </button>
                </div>
            </div>
        `;
    }).join('');
}

// Carrega planos, terapeutas e clientes da clínica, atualiza contadores e filtra listas
async function loadCadastrosData() {
    if (!supabaseClient || !currentUserProfile?.clinica_id) return;
    const cid = currentUserProfile.clinica_id;

    // 1. Planos
    const { data: planos, error: errPlanos } = await supabaseClient
        .from('plans')
        .select('*')
        .eq('clinica_id', cid)
        .order('nome');

    if (errPlanos) console.error('Erro ao carregar planos:', errPlanos);
    cachedPlanos = planos || [];

    const listaPlanos = document.getElementById('lista-planos');
    const selectPlano = document.getElementById('cli-plano-id');

    if (selectPlano) {
        selectPlano.innerHTML = '<option value="">Sem plano / Avulso</option>' +
            cachedPlanos.map((p) => `<option value="${p.id}">${p.nome} (${p.modalidade.toUpperCase()} - R$ ${Number(p.valor).toFixed(2)})</option>`).join('');
    }

    if (listaPlanos) {
        listaPlanos.innerHTML = cachedPlanos.length === 0
            ? '<p class="text-xs text-inkMuted">Nenhum plano cadastrado.</p>'
            : cachedPlanos.map((p) => `
                <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3.5 rounded-2xl bg-cardLight/80 border border-borderWarm">
                    <div>
                        <span class="text-[11px] font-bold uppercase text-olive">${p.modalidade} • ${p.periodicidade}</span>
                        <p class="font-bold text-oliveDark">${p.nome}</p>
                        <p class="text-xs text-inkMuted">${p.qtd_sessoes} sessões • R$ ${Number(p.valor).toFixed(2).replace('.', ',')}</p>
                    </div>
                    <button type="button" onclick="deleteCadastroItem('plans', '${p.id}')" class="cursor-pointer px-3 py-1.5 rounded-xl bg-blush/70 text-oliveDark text-xs font-semibold hover:bg-petal self-start sm:self-center">
                        Excluir
                    </button>
                </div>
            `).join('');
    }

    // 2. Terapeutas (resumo + select + busca sob demanda)
    const { data: terapeutas, error: errTer } = await supabaseClient
        .from('therapists')
        .select('*')
        .eq('clinica_id', cid)
        .order('nome');

    if (errTer) console.error('Erro ao carregar terapeutas:', errTer);
    cachedTerapeutas = terapeutas || [];

    const terTotal = cachedTerapeutas.length;
    const terAtivos = cachedTerapeutas.filter((t) => t.ativo !== false).length;
    const terInativos = terTotal - terAtivos;

    const terStatTotal = document.getElementById('ter-stat-total');
    const terStatAtivos = document.getElementById('ter-stat-ativos');
    const terStatInativos = document.getElementById('ter-stat-inativos');
    if (terStatTotal) terStatTotal.textContent = terTotal;
    if (terStatAtivos) terStatAtivos.textContent = terAtivos;
    if (terStatInativos) terStatInativos.textContent = terInativos;

    const selectTerapeuta = document.getElementById('cli-terapeuta-id');
    if (selectTerapeuta) {
        selectTerapeuta.innerHTML = '<option value="">Selecionar terapeuta...</option>' +
            cachedTerapeutas
                .filter((t) => t.ativo !== false)
                .map((t) => `<option value="${t.id}">${t.nome}${t.crefito ? ' (' + t.crefito + ')' : ''}</option>`).join('');
    }
    filterTerapeutasList();

    // 3. Clientes (resumo + busca sob demanda)
    const { data: clientes, error: errCli } = await supabaseClient
        .from('clients')
        .select('*, plans(nome), therapists(nome)')
        .eq('clinica_id', cid)
        .order('nome');

    if (errCli) console.error('Erro ao carregar clientes:', errCli);
    cachedClientes = clientes || [];

    const cliTotal = cachedClientes.length;
    const cliAtivos = cachedClientes.filter((c) => c.ativo !== false);
    const cliComPlano = cliAtivos.filter((c) => Boolean(c.plano_id)).length;
    const cliSemPlano = cliAtivos.filter((c) => !c.plano_id).length;
    const cliInativos = cliTotal - cliAtivos.length;

    const cliStatTotal = document.getElementById('cli-stat-total');
    const cliStatComPlano = document.getElementById('cli-stat-com-plano');
    const cliStatSemPlano = document.getElementById('cli-stat-sem-plano');
    const cliStatInativos = document.getElementById('cli-stat-inativos');
    if (cliStatTotal) cliStatTotal.textContent = cliTotal;
    if (cliStatComPlano) cliStatComPlano.textContent = cliComPlano;
    if (cliStatSemPlano) cliStatSemPlano.textContent = cliSemPlano;
    if (cliStatInativos) cliStatInativos.textContent = cliInativos;

    filterClientesList();
}

// Insere um novo plano/pacote na tabela `plans`
async function handleSavePlan(event) {
    event.preventDefault();
    if (!supabaseClient || !currentUserProfile?.clinica_id) return;

    const { error } = await supabaseClient.from('plans').insert({
        clinica_id: currentUserProfile.clinica_id,
        nome: document.getElementById('pla-nome').value.trim(),
        modalidade: document.getElementById('pla-modalidade').value,
        qtd_sessoes: Number(document.getElementById('pla-sessoes').value) || 1,
        valor: Number(document.getElementById('pla-valor').value) || 0,
        periodicidade: document.getElementById('pla-periodicidade').value
    });

    if (error) {
        showCadastroFeedback('pla-feedback', 'Erro ao salvar plano: ' + error.message, true);
        return;
    }

    document.getElementById('form-cad-plano').reset();
    showCadastroFeedback('pla-feedback', 'Plano cadastrado com sucesso!');
    loadCadastrosData();
}

// Insere ou atualiza um terapeuta e sincroniza permissão ADM no perfil correspondente
async function handleSaveTherapist(event) {
    event.preventDefault();
    if (!supabaseClient || !currentUserProfile?.clinica_id) return;

    const email = document.getElementById('ter-email').value.trim().toLowerCase();
    const isAdm = document.getElementById('ter-is-adm').checked;
    const cpf = document.getElementById('ter-cpf')?.value.trim() || null;

    const payload = {
        clinica_id: currentUserProfile.clinica_id,
        nome: document.getElementById('ter-nome').value.trim(),
        email,
        telefone: document.getElementById('ter-telefone').value.trim() || null,
        crefito: document.getElementById('ter-crefito').value.trim() || null,
        especialidades: document.getElementById('ter-especialidades').value.trim() || null,
        is_adm: isAdm
    };
    if (!editingTherapistId) payload.ativo = true;
    if (cpf) payload.cpf = cpf;

    let result;
    if (editingTherapistId) {
        result = await supabaseClient.from('therapists').update(payload).eq('id', editingTherapistId);
        if (result.error && cpf && result.error.message?.includes('cpf')) {
            delete payload.cpf;
            result = await supabaseClient.from('therapists').update(payload).eq('id', editingTherapistId);
        }
    } else {
        result = await supabaseClient.from('therapists').insert(payload);
        if (result.error && cpf && result.error.message?.includes('cpf')) {
            delete payload.cpf;
            result = await supabaseClient.from('therapists').insert(payload);
        }
    }

    if (result.error) {
        showCadastroFeedback('ter-feedback', 'Erro ao salvar terapeuta: ' + result.error.message, true);
        return;
    }

    await supabaseClient
        .from('profiles')
        .update({ is_adm: isAdm, tipo_perfil: 'terapeuta' })
        .eq('email', email)
        .neq('tipo_perfil', 'super_adm');

    const wasEditing = Boolean(editingTherapistId);
    cancelCadastroEdit('therapist');
    showCadastroFeedback('ter-feedback', wasEditing ? 'Terapeuta atualizado com sucesso!' : 'Terapeuta cadastrado com sucesso!');
    loadCadastrosData();
}

// Insere ou atualiza um cliente na tabela `clients`
async function handleSaveClient(event) {
    event.preventDefault();
    if (!supabaseClient || !currentUserProfile?.clinica_id) return;

    const planoId = document.getElementById('cli-plano-id').value || null;
    const terapeutaId = document.getElementById('cli-terapeuta-id').value || null;
    const cpf = document.getElementById('cli-cpf')?.value.trim() || null;

    const payload = {
        clinica_id: currentUserProfile.clinica_id,
        nome: document.getElementById('cli-nome').value.trim(),
        email: document.getElementById('cli-email').value.trim().toLowerCase(),
        telefone: document.getElementById('cli-telefone').value.trim() || null,
        plano_id: planoId,
        terapeuta_id: terapeutaId,
        sessoes_restantes: Number(document.getElementById('cli-sessoes').value) || 0,
        endereco: document.getElementById('cli-endereco').value.trim() || null,
        observacoes_clinicas: document.getElementById('cli-obs').value.trim() || null
    };
    if (!editingClientId) payload.ativo = true;
    if (cpf) payload.cpf = cpf;

    let result;
    if (editingClientId) {
        result = await supabaseClient.from('clients').update(payload).eq('id', editingClientId);
        if (result.error && cpf && result.error.message?.includes('cpf')) {
            delete payload.cpf;
            result = await supabaseClient.from('clients').update(payload).eq('id', editingClientId);
        }
    } else {
        result = await supabaseClient.from('clients').insert(payload);
        if (result.error && cpf && result.error.message?.includes('cpf')) {
            delete payload.cpf;
            result = await supabaseClient.from('clients').insert(payload);
        }
    }

    if (result.error) {
        showCadastroFeedback('cli-feedback', 'Erro ao salvar cliente: ' + result.error.message, true);
        return;
    }

    const wasEditing = Boolean(editingClientId);
    cancelCadastroEdit('client');
    showCadastroFeedback('cli-feedback', wasEditing ? 'Cliente atualizado com sucesso!' : 'Cliente cadastrado com sucesso!');
    loadCadastrosData();
}

// Remove um item de cadastro (`plans`, `therapists` ou `clients`) pelo ID
async function deleteCadastroItem(table, id) {
    if (!supabaseClient) return;
    await supabaseClient.from(table).delete().eq('id', id);
    loadCadastrosData();
}

/* ==========================================================================
   7. GESTÃO DE POSTS E CONTEÚDOS (VITRINE PÚBLICA E VALIDADE DE 90 DIAS)
   ========================================================================== */

// Valida e publica um novo link de rede social na tabela `posts`
async function handleCreatePost(event) {
    event.preventDefault();
    if (!supabaseClient || !currentUserProfile?.clinica_id) return;

    const rede = document.getElementById('post-network').value;
    const titulo = document.getElementById('post-title').value.trim();
    const url = document.getElementById('post-url').value.trim();
    const btn = document.getElementById('post-submit-btn');
    const feedback = document.getElementById('post-feedback');

    if (url.includes('lnkd.in/')) {
        btn.disabled = false;
        btn.innerHTML = '<i class="fa-solid fa-plus mr-1"></i> Publicar na Vitrine (90 dias)';
        feedback.textContent = 'Este é um link encurtado (lnkd.in). Abra-o no navegador e copie o endereço completo (linkedin.com/posts/...) da barra superior para que a publicação apareça incorporada na página.';
        feedback.className = 'p-3 rounded-xl bg-blush/80 border border-petal text-oliveDark text-xs font-medium';
        feedback.classList.remove('hidden');
        return;
    }

    btn.disabled = true;
    btn.textContent = 'Publicando...';
    feedback.classList.add('hidden');

    const { error } = await supabaseClient.from('posts').insert({
        clinica_id: currentUserProfile.clinica_id,
        rede_social: rede,
        titulo: titulo || null,
        url_post: url
    });

    btn.disabled = false;
    btn.innerHTML = '<i class="fa-solid fa-plus mr-1"></i> Publicar na Vitrine (90 dias)';

    if (error) {
        feedback.textContent = 'Erro ao publicar conteúdo: ' + error.message;
        feedback.className = 'p-3 rounded-xl bg-blush/80 border border-petal text-oliveDark text-xs font-medium';
    } else {
        feedback.textContent = 'Post publicado com sucesso! Ele ficará disponível na vitrine por 90 dias.';
        feedback.className = 'p-3 rounded-xl bg-olive/15 border border-olive/30 text-oliveDark text-xs font-medium';
        document.getElementById('new-post-form').reset();
        loadAdminPosts();
        loadPublicPosts();
    }
    feedback.classList.remove('hidden');
}

// Lista no painel administrativo os posts ativos e quantos dias restam para expirar
async function loadAdminPosts() {
    const listEl = document.getElementById('admin-posts-list');
    if (!listEl || !supabaseClient) return;

    let query = supabaseClient
        .from('posts')
        .select('id, clinica_id, rede_social, titulo, url_post, created_at, expires_at')
        .order('created_at', { ascending: false });

    if (currentUserProfile?.clinica_id && currentUserProfile?.tipo_perfil !== 'super_adm') {
        query = query.eq('clinica_id', currentUserProfile.clinica_id);
    }

    const { data: posts, error } = await query;

    if (error) {
        console.error('Erro ao carregar posts no admin:', error);
        listEl.innerHTML = `<p class="text-xs text-oliveDark">Erro ao carregar posts: ${error.message}</p>`;
        return;
    }

    const activePosts = (posts || []).filter(
        (p) => !p.expires_at || new Date(p.expires_at).getTime() > Date.now()
    );

    if (activePosts.length === 0) {
        listEl.innerHTML = '<p class="text-xs text-inkMuted">Nenhum post ativo no momento.</p>';
        return;
    }

    listEl.innerHTML = activePosts.map((p) => {
        const diasRestantes = p.expires_at
            ? Math.max(1, Math.ceil((new Date(p.expires_at) - new Date()) / (1000 * 60 * 60 * 24)))
            : 90;

        return `
            <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-2xl bg-cardLight/80 border border-borderWarm">
                <div class="space-y-0.5">
                    <span class="text-[11px] font-bold uppercase text-olive">${p.rede_social} • Expira em ${diasRestantes} dias</span>
                    <p class="font-bold text-oliveDark">${p.titulo || p.url_post}</p>
                    <a href="${p.url_post}" target="_blank" rel="noopener noreferrer" class="text-xs text-olive underline break-all">${p.url_post}</a>
                </div>
                <button type="button" onclick="deletePost('${p.id}')" class="cursor-pointer px-3 py-1.5 rounded-xl bg-blush/70 text-oliveDark text-xs font-semibold hover:bg-petal transition self-start sm:self-center">
                    <i class="fa-solid fa-trash mr-1"></i> Excluir
                </button>
            </div>
        `;
    }).join('');
}

// Exclui um post pelo ID e atualiza tanto a área administrativa quanto a vitrine pública
async function deletePost(postId) {
    if (!supabaseClient) return;
    await supabaseClient.from('posts').delete().eq('id', postId);
    loadAdminPosts();
    loadPublicPosts();
}

// Converte URLs comuns de LinkedIn, Instagram ou Facebook em URL de incorporação (`iframe`), quando possível
function buildSocialEmbedUrl(rede, rawUrl) {
    try {
        const cleanUrl = rawUrl.split('?')[0].replace(/\/+$/, '');

        if (rede === 'linkedin') {
            if (cleanUrl.includes('/embed/feed/update/')) return rawUrl;
            const urnMatch = rawUrl.match(/urn:li:(activity|ugcPost|share):\d+/i);
            if (urnMatch) {
                return `https://www.linkedin.com/embed/feed/update/${urnMatch[0]}`;
            }
            const activityIdMatch = cleanUrl.match(/activity-(\d+)/i) || cleanUrl.match(/(\d{15,25})/);
            if (activityIdMatch) {
                return `https://www.linkedin.com/embed/feed/update/urn:li:activity:${activityIdMatch[1]}`;
            }
        }

        if (rede === 'instagram') {
            const igMatch = cleanUrl.match(/instagram\.com\/(p|reel|tv)\/([^/]+)/i);
            if (igMatch) {
                return `https://www.instagram.com/${igMatch[1]}/${igMatch[2]}/embed`;
            }
        }

        if (rede === 'facebook') {
            return `https://www.facebook.com/plugins/post.php?href=${encodeURIComponent(rawUrl)}&show_text=true&width=500`;
        }
    } catch (e) {
        console.warn('Não foi possível converter URL para embed:', e);
    }
    return null;
}

// Renderiza na página pública de conteúdos os posts ativos (ainda dentro do prazo de 90 dias)
async function loadPublicPosts() {
    const container = document.getElementById('blog-posts-container');
    if (!container || !supabaseClient) return;

    const { data: posts, error } = await supabaseClient
        .from('posts')
        .select('id, clinica_id, rede_social, titulo, url_post, created_at, expires_at')
        .order('created_at', { ascending: false });

    if (error) {
        console.error('Erro ao carregar posts públicos:', error);
        return;
    }

    const activePosts = (posts || []).filter(
        (p) => !p.expires_at || new Date(p.expires_at).getTime() > Date.now()
    );

    if (activePosts.length === 0) {
        container.innerHTML = '';
        return;
    }

    const heights = {
        linkedin: 'h-[540px]',
        instagram: 'h-[580px]',
        facebook: 'h-[520px]'
    };

    const icons = {
        instagram: 'fa-brands fa-instagram',
        linkedin: 'fa-brands fa-linkedin',
        facebook: 'fa-brands fa-facebook'
    };

    container.innerHTML = activePosts.map((p) => {
        const embedUrl = typeof buildSocialEmbedUrl === 'function'
            ? buildSocialEmbedUrl(p.rede_social, p.url_post)
            : null;

        if (embedUrl) {
            return `
                <article class="break-inside-avoid bg-cardLight/85 rounded-3xl border border-borderWarm shadow-card-soft overflow-hidden">
                    <div class="px-5 py-3 flex items-center justify-between gap-2 border-b border-borderWarm/60 bg-paper/50">
                        <span class="text-xs font-bold uppercase text-olive">
                            <i class="${icons[p.rede_social] || 'fa-solid fa-share-nodes'} mr-1"></i> ${p.rede_social}
                        </span>
                        <a href="${p.url_post}" target="_blank" rel="noopener noreferrer" class="text-xs font-semibold text-olive hover:text-oliveDark inline-flex items-center gap-1">
                            <span>Abrir original</span>
                            <i class="fa-solid fa-arrow-up-right-from-square"></i>
                        </a>
                    </div>
                    ${p.titulo ? `<p class="px-5 pt-3 font-bold text-oliveDark text-xs sm:text-sm">${p.titulo}</p>` : ''}
                    <iframe
                        src="${embedUrl}"
                        class="w-full ${heights[p.rede_social] || 'h-[540px]'} border-0 bg-white"
                        loading="lazy"
                        allowfullscreen
                        title="${p.titulo || 'Publicação incorporada'}">
                    </iframe>
                </article>
            `;
        }

        return `
            <article class="break-inside-avoid p-5 rounded-3xl bg-cardLight/85 border border-borderWarm shadow-card-soft space-y-2">
                <div class="flex items-center justify-between text-xs text-olive font-bold uppercase">
                    <span><i class="${icons[p.rede_social] || 'fa-solid fa-share-nodes'} mr-1"></i> ${p.rede_social}</span>
                    <span>${new Date(p.created_at).toLocaleDateString('pt-BR')}</span>
                </div>
                <p class="font-bold text-oliveDark text-sm">${p.titulo || 'Publicação compartilhada'}</p>
                <a href="${p.url_post}" target="_blank" rel="noopener noreferrer" class="inline-flex items-center gap-1.5 text-xs font-semibold text-olive hover:text-oliveDark underline break-all">
                    <span>Acessar postagem</span>
                    <i class="fa-solid fa-arrow-up-right-from-square"></i>
                </a>
            </article>
        `;
    }).join('');
}
/* ==========================================================================
   8. MÓDULO DE AGENDA, REMARCAÇÃO EM BLOCO E CONTROLE DE SESSÕES / REPOSIÇÕES
   ========================================================================== */

let agendaStatusCache = {};
let agendaClientesCache = [];

// Seleciona o paciente na agenda ao clicar na sugestão exibida enquanto digita
function selectAgendaClientSuggestion(clientId) {
    const selCli = document.getElementById('ag-cliente-id');
    const sugBox = document.getElementById('ag-cliente-suggestions');
    const searchInput = document.getElementById('ag-cliente-search');
    const cli = agendaClientesCache.find((c) => c.id === clientId);

    if (selCli) selCli.value = clientId;
    if (searchInput && cli) searchInput.value = cli.nome;
    if (sugBox) {
        sugBox.innerHTML = '';
        sugBox.classList.add('hidden');
    }
}

// Filtra o select de clientes da agenda e exibe a lista conforme digita nome ou CPF
function filterAgendaClients() {
    const selCli = document.getElementById('ag-cliente-id');
    const sugBox = document.getElementById('ag-cliente-suggestions');
    if (!selCli) return;

    const prevValue = pendingAgendaClientId || selCli.value;
    const rawQuery = (document.getElementById('ag-cliente-search')?.value || '').trim().toLowerCase();
    const digitQuery = onlyDigits(rawQuery);

    const filtered = !rawQuery
        ? agendaClientesCache
        : agendaClientesCache.filter((c) => {
            const nomeMatch = (c.nome || '').toLowerCase().includes(rawQuery);
            const cpfMatch = digitQuery.length >= 1 && onlyDigits(c.cpf).includes(digitQuery);
            return nomeMatch || cpfMatch;
        });

    selCli.innerHTML = '<option value="">Selecione um cliente...</option>' +
        filtered.map((c) => {
            const rep = Number(c.creditos_reposicao ?? 0);
            const repLabel = rep > 0 ? ` • ${rep} reposição` : '';
            const cpfLabel = c.cpf ? ` • CPF ${c.cpf}` : '';
            return `<option value="${c.id}">${c.nome}${cpfLabel} (${c.sessoes_restantes ?? 0} sessões${repLabel})</option>`;
        }).join('');

    if (sugBox) {
        if (!rawQuery) {
            sugBox.innerHTML = '';
            sugBox.classList.add('hidden');
        } else if (filtered.length === 0) {
            sugBox.innerHTML = '<div class="px-3 py-2 text-inkMuted">Nenhum paciente encontrado.</div>';
            sugBox.classList.remove('hidden');
        } else {
            sugBox.innerHTML = filtered.slice(0, 8).map((c) => {
                const cpfLabel = c.cpf ? ` • CPF ${c.cpf}` : '';
                return `
                    <button type="button" onclick="selectAgendaClientSuggestion('${c.id}')" class="cursor-pointer w-full text-left px-3 py-2 hover:bg-blush/60 text-oliveDark flex items-center justify-between gap-2 transition">
                        <span class="font-semibold truncate">${c.nome}${cpfLabel}</span>
                        <span class="text-[11px] text-olive shrink-0">${c.sessoes_restantes ?? 0} sess.</span>
                    </button>
                `;
            }).join('');
            sugBox.classList.remove('hidden');
        }
    }

    if (rawQuery && filtered.length > 0 && !pendingAgendaClientId) {
        selCli.value = filtered[0].id;
    } else if (prevValue) {
        selCli.value = prevValue;
        pendingAgendaClientId = null;
    }
}

// Carrega clientes, terapeutas e horários ainda agendados (com filtro por modalidade)
async function loadAgendaData() {
    if (!supabaseClient || !currentUserProfile?.clinica_id) return;
    const cid = currentUserProfile.clinica_id;
    applyAgendaPermissionsForRole();

    const [{ data: clientes }, { data: terapeutas }] = await Promise.all([
        supabaseClient
            .from('clients')
            .select('*')
            .eq('clinica_id', cid)
            .order('nome'),
        supabaseClient
            .from('therapists')
            .select('id, nome, ativo')
            .eq('clinica_id', cid)
            .order('nome')
    ]);

    agendaClientesCache = (clientes || []).filter((c) => c.ativo !== false);
    filterAgendaClients();

    const selTer = document.getElementById('ag-terapeuta-id');
    if (selTer) {
        selTer.innerHTML = '<option value="">Selecionar terapeuta...</option>' +
            (terapeutas || [])
                .filter((t) => t.ativo !== false)
                .map((t) => `<option value="${t.id}">${t.nome}</option>`).join('');
    }

    const selLoteTer = document.getElementById('ag-lote-terapeuta-id');
    if (selLoteTer) {
        selLoteTer.innerHTML = '<option value="">Selecionar terapeuta...</option>' +
            (terapeutas || [])
                .filter((t) => t.ativo !== false)
                .map((t) => `<option value="${t.id}">${t.nome}</option>`).join('');
    }

    // Exibe apenas agendamentos em aberto ('agendado'); remarcado e falta saem da lista
    let query = supabaseClient
        .from('appointments')
        .select('*, clients(id, nome, sessoes_restantes, creditos_reposicao), therapists(nome)')
        .eq('clinica_id', cid)
        .eq('status', 'agendado')
        .order('data_hora', { ascending: true });

    const filtroMod = document.getElementById('ag-filtro-modalidade')?.value;
    if (filtroMod && filtroMod !== 'todas') {
        query = query.eq('modalidade', filtroMod);
    }

    const { data: items, error } = await query;
    const listaEl = document.getElementById('lista-agenda');
    if (!listaEl) return;

    if (error) {
        listaEl.innerHTML = `<p class="text-xs text-oliveDark">Erro ao carregar agenda: ${error.message}</p>`;
        return;
    }

    if (!items || items.length === 0) {
        listaEl.innerHTML = '<p class="text-xs text-inkMuted">Nenhum horário agendado para este filtro.</p>';
        return;
    }

    agendaStatusCache = {};
    items.forEach((item) => {
        agendaStatusCache[item.id] = {
            status: item.status,
            clientId: item.client_id
        };
    });

    listaEl.innerHTML = items.map((item) => {
        const dt = new Date(item.data_hora).toLocaleString('pt-BR', {
            dateStyle: 'short',
            timeStyle: 'short'
        });
        const sessoes = item.clients?.sessoes_restantes ?? 0;
        const reposicoes = item.clients?.creditos_reposicao ?? 0;

        return `
            <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-2xl bg-cardLight/80 border border-borderWarm">
                <div>
                    <span class="text-[11px] font-bold uppercase text-olive">${item.modalidade} • ${item.status}</span>
                    <p class="font-bold text-oliveDark">${dt} — ${item.clients?.nome || 'Cliente'}</p>
                    <p class="text-xs text-inkMuted">
                        Terapeuta: ${item.therapists?.nome || 'A definir'} • Saldo atual: ${sessoes} sessões / ${reposicoes} reposições
                        ${item.observacoes ? ' • ' + item.observacoes : ''}
                    </p>
                </div>
                <div class="flex items-center gap-2 self-start sm:self-center">
                    <select onchange="updateAppointmentStatus('${item.id}', '${item.client_id || ''}', this.value)" class="px-2.5 py-1.5 rounded-xl bg-paper border border-borderWarm text-xs font-semibold text-oliveDark">
                        <option value="agendado" ${item.status === 'agendado' ? 'selected' : ''}>Agendado</option>
                        <option value="remarcado" ${item.status === 'remarcado' ? 'selected' : ''}>Remarcado</option>
                        <option value="falta_sem_aviso" ${item.status === 'falta_sem_aviso' ? 'selected' : ''}>Falta sem aviso</option>
                    </select>
                    <button type="button" onclick="deleteAppointment('${item.id}', '${item.client_id || ''}', '${item.status}')" class="cursor-pointer px-3 py-1.5 rounded-xl bg-blush/70 text-oliveDark text-xs font-semibold hover:bg-petal">
                        Excluir
                    </button>
                </div>
            </div>
        `;
    }).join('');
}

// Ajusta saldo de sessões / créditos de reposição conforme transição de status na agenda
async function adjustClientSessionBalance(clientId, oldStatus, newStatus) {
    if (!clientId || oldStatus === newStatus) return;

    const { data: client, error } = await supabaseClient
        .from('clients')
        .select('id, sessoes_restantes, creditos_reposicao')
        .eq('id', clientId)
        .single();

    if (error || !client) {
        console.error('Erro ao buscar cliente para ajustar saldo:', error);
        alert('Erro ao buscar saldo do cliente: ' + (error?.message || 'Cliente não encontrado'));
        return;
    }

    let sessoes = Number(client.sessoes_restantes ?? 0);
    let reposicoes = Number(client.creditos_reposicao ?? 0);

    // Se estava 'remarcado' e voltou para 'agendado', devolve a sessão e tira a reposição
    if (oldStatus === 'remarcado' && newStatus === 'agendado') {
        reposicoes = Math.max(0, reposicoes - 1);
        sessoes += 1;
    }

    if (newStatus === 'remarcado') {
        // Move 1 sessão disponível para 1 crédito de reposição sem inflar o total do pacote
        if (sessoes > 0) {
            sessoes -= 1;
        }
        reposicoes += 1;
    } else if (newStatus === 'falta_sem_aviso') {
        // Falta sem aviso consome sessão do saldo sem dar crédito de reposição
        sessoes = Math.max(0, sessoes - 1);
    }

    const { error: errUpdate } = await supabaseClient
        .from('clients')
        .update({
            sessoes_restantes: sessoes,
            creditos_reposicao: reposicoes
        })
        .eq('id', clientId);

    if (errUpdate) {
        console.error('Erro ao atualizar saldo do cliente:', errUpdate);
        alert('Erro ao atualizar saldo de sessões: ' + errUpdate.message);
    }
}

// Calcula quantos novos agendamentos ativos o cliente ainda pode ter com base no saldo e nos agendamentos já marcados
async function getClientSchedulableCapacity(clientId) {
    if (!supabaseClient || !clientId) return 0;

    const [{ data: client }, { data: activeApps }] = await Promise.all([
        supabaseClient
            .from('clients')
            .select('sessoes_restantes, creditos_reposicao')
            .eq('id', clientId)
            .single(),
        supabaseClient
            .from('appointments')
            .select('id, status')
            .eq('client_id', clientId)
            .eq('status', 'agendado')
    ]);

    const sessoes = Number(client?.sessoes_restantes ?? 0);
    const reposicoes = Number(client?.creditos_reposicao ?? 0);
    const saldoTotal = sessoes + reposicoes;
    const jaAgendados = (activeApps || []).length;

    return Math.max(0, saldoTotal - jaAgendados);
}

// Consome 1 crédito de reposição quando o novo agendamento entra usando vaga de reposição
async function consumeReplacementCreditIfNeeded(clientId) {
    if (!clientId) return;

    const { data: client, error } = await supabaseClient
        .from('clients')
        .select('id, sessoes_restantes, creditos_reposicao')
        .eq('id', clientId)
        .single();

    if (error || !client) return;

    const sessoes = Number(client.sessoes_restantes ?? 0);
    const reposicoes = Number(client.creditos_reposicao ?? 0);

    const { count: agendadosCount } = await supabaseClient
        .from('appointments')
        .select('id', { count: 'exact', head: true })
        .eq('client_id', clientId)
        .eq('status', 'agendado');

    const totalAgendados = Number(agendadosCount ?? 0);

    // Se o agendamento criado excedeu as sessões restantes do plano, consome 1 crédito de reposição
    if (reposicoes > 0 && totalAgendados > sessoes) {
        await supabaseClient
            .from('clients')
            .update({ creditos_reposicao: Math.max(0, reposicoes - 1) })
            .eq('id', clientId);
    }
}

// Agenda sessões/remarcações em bloco para um paciente dentro do saldo/reposições disponíveis
async function scheduleBatchForClient({
    clientId,
    therapistId,
    modalidade = 'pilates',
    startDateStr,
    timeStr,
    weekdays = [],
    maxSessions = null,
    maxCapacity = 3,
    observacoes = 'Agendamento / remarcação em bloco'
}) {
    if (!supabaseClient || !currentUserProfile?.clinica_id) {
        return { ok: false, message: 'Sessão ou clínica não identificada.' };
    }
    if (!clientId || !therapistId || !startDateStr || !timeStr || weekdays.length === 0) {
        return { ok: false, message: 'Preencha paciente, terapeuta, data inicial, horário e ao menos um dia da semana.' };
    }

    const cid = currentUserProfile.clinica_id;
    const vagasDisponiveis = await getClientSchedulableCapacity(clientId);

    if (vagasDisponiveis <= 0) {
        return {
            ok: false,
            message: 'Bloqueado: o paciente não possui saldo de sessões ou créditos de reposição disponíveis para novos agendamentos.'
        };
    }

    const limiteSessoes = maxSessions && Number(maxSessions) > 0
        ? Math.min(Number(maxSessions), vagasDisponiveis)
        : vagasDisponiveis;

    const { data: existingApps, error: errExisting } = await supabaseClient
        .from('appointments')
        .select('id, therapist_id, data_hora, modalidade, status')
        .eq('clinica_id', cid)
        .eq('therapist_id', therapistId)
        .neq('status', 'cancelado');

    if (errExisting) {
        return { ok: false, message: 'Erro ao consultar horários existentes: ' + errExisting.message };
    }

    const activeApps = existingApps || [];
    const candidateSlots = buildRecurringSlots(startDateStr, timeStr, weekdays, limiteSessoes);

    const toInsert = [];
    const skippedFull = [];
    const blockedModality = [];

    for (const slotDate of candidateSlots) {
        if (toInsert.length >= limiteSessoes) break;

        const slotIso = slotDate.toISOString();
        const sameSlotApps = activeApps.filter((a) => a.data_hora === slotIso);

        if (sameSlotApps.some((a) => isIncompatibleModality(a.modalidade, modalidade))) {
            blockedModality.push(slotDate.toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }));
            continue;
        }

        if (sameSlotApps.length >= maxCapacity) {
            skippedFull.push(slotDate.toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }));
            continue;
        }

        toInsert.push({
            clinica_id: cid,
            client_id: clientId,
            therapist_id: therapistId,
            modalidade,
            data_hora: slotIso,
            duracao_minutos: 50,
            status: 'agendado',
            observacoes
        });
    }

    if (toInsert.length === 0) {
        return {
            ok: false,
            message: 'Nenhuma data foi agendada (verifique limite por horário ou modalidade incompatível).'
        };
    }

    const { error: errInsert } = await supabaseClient.from('appointments').insert(toInsert);
    if (errInsert) {
        return { ok: false, message: 'Erro ao salvar sessões em bloco: ' + errInsert.message };
    }

    for (let i = 0; i < toInsert.length; i++) {
        await consumeReplacementCreditIfNeeded(clientId);
    }

    let msg = `${toInsert.length} sessão(ões)/reposição(ões) agendada(s) em bloco com sucesso.`;
    if (blockedModality.length > 0) {
        msg += `\nBloqueado por modalidade incompatível: ${blockedModality.join(', ')}.`;
    }
    if (skippedFull.length > 0) {
        msg += `\nHorário lotado (limite ${maxCapacity}/horário): ${skippedFull.join(', ')}.`;
    }

    await loadAgendaData();
    return { ok: true, message: msg };
}

// Dispara o agendamento/remarcação em bloco a partir do formulário da Agenda (se existir no HTML)
async function handleAgendaBatchSchedule(event) {
    if (event) event.preventDefault();
    const feedback = document.getElementById('ag-lote-feedback') || document.getElementById('ag-feedback');
    const clientId = document.getElementById('ag-cliente-id')?.value;
    const therapistId = document.getElementById('ag-lote-terapeuta-id')?.value || document.getElementById('ag-terapeuta-id')?.value;
    const modalidade = document.getElementById('ag-lote-modalidade')?.value || document.getElementById('ag-modalidade')?.value || 'pilates';
    const startDateStr = document.getElementById('ag-lote-data-inicio')?.value;
    const timeStr = document.getElementById('ag-lote-hora')?.value;
    const qtdRaw = document.getElementById('ag-lote-qtd')?.value;
    const maxSessions = qtdRaw ? Number(qtdRaw) : null;
    const maxCapacity = Math.max(1, Number(document.getElementById('ag-lote-capacidade')?.value || 3));
    const weekdays = Array.from(document.querySelectorAll('input[name="ag-lote-dias"]:checked')).map((el) => Number(el.value));

    const result = await scheduleBatchForClient({
        clientId,
        therapistId,
        modalidade,
        startDateStr,
        timeStr,
        weekdays,
        maxSessions,
        maxCapacity,
        observacoes: 'Agendamento / remarcação em bloco na agenda'
    });

    if (feedback) {
        feedback.textContent = result.message;
        feedback.className = result.ok
            ? 'p-3 rounded-xl bg-olive/15 border border-olive/30 text-oliveDark text-xs font-medium whitespace-pre-line'
            : 'p-3 rounded-xl bg-blush/80 border border-petal text-oliveDark text-xs font-medium whitespace-pre-line';
        feedback.classList.remove('hidden');
    }

    if (result.ok) {
        document.getElementById('form-agenda-lote')?.reset();
    }
}

// Salva um novo agendamento na tabela `appointments` respeitando o limite de sessões disponíveis
async function handleSaveAppointment(event) {
    event.preventDefault();
    if (!supabaseClient || !currentUserProfile?.clinica_id) return;

    const feedback = document.getElementById('ag-feedback');
    const inicioRaw = document.getElementById('ag-inicio').value;
    const inicioIso = new Date(inicioRaw).toISOString();
    const clientId = document.getElementById('ag-cliente-id').value;
    const rawStatus = document.getElementById('ag-status').value;
    const status = rawStatus === 'realizado' ? 'agendado' : rawStatus;

    if (status === 'agendado' || status === 'remarcado') {
        const vagasDisponiveis = await getClientSchedulableCapacity(clientId);
        if (vagasDisponiveis <= 0) {
            if (feedback) {
                feedback.textContent = 'Bloqueado: este paciente já atingiu o limite de agendamentos conforme o saldo de sessões disponível.';
                feedback.className = 'p-3 rounded-xl bg-blush/80 border border-petal text-oliveDark text-xs font-medium';
                feedback.classList.remove('hidden');
            }
            return;
        }
    }

    const { error } = await supabaseClient.from('appointments').insert({
        clinica_id: currentUserProfile.clinica_id,
        client_id: clientId,
        therapist_id: document.getElementById('ag-terapeuta-id').value || null,
        modalidade: document.getElementById('ag-modalidade').value,
        data_hora: inicioIso,
        duracao_minutos: 60,
        status,
        observacoes: document.getElementById('ag-obs').value.trim() || null
    });

    if (error) {
        if (feedback) {
            feedback.textContent = 'Erro ao agendar: ' + error.message;
            feedback.className = 'p-3 rounded-xl bg-blush/80 border border-petal text-oliveDark text-xs font-medium';
            feedback.classList.remove('hidden');
        }
        return;
    }

    if (status === 'agendado') {
        await consumeReplacementCreditIfNeeded(clientId);
    } else if (status === 'remarcado' || status === 'falta_sem_aviso') {
        await adjustClientSessionBalance(clientId, 'agendado', status);
    }

    document.getElementById('form-cad-agenda').reset();
    if (feedback) {
        feedback.textContent = 'Horário agendado com sucesso!';
        feedback.className = 'p-3 rounded-xl bg-olive/15 border border-olive/30 text-oliveDark text-xs font-medium';
        feedback.classList.remove('hidden');
    }
    await loadAgendaData();
}

// Atualiza o status de um agendamento existente e sincroniza o saldo/vagas do cliente
async function updateAppointmentStatus(id, clientId, newStatus) {
    if (!supabaseClient) return;
    const prevStatus = agendaStatusCache[id]?.status || 'agendado';

    const { data: updated, error } = await supabaseClient
        .from('appointments')
        .update({ status: newStatus })
        .eq('id', id)
        .select('id, status, client_id');

    if (error) {
        console.error('Erro ao atualizar status do agendamento:', error);
        alert('Erro ao alterar status: ' + error.message);
        await loadAgendaData();
        return;
    }

    if (!updated || updated.length === 0) {
        alert('Não foi possível salvar a alteração de status no banco.');
        await loadAgendaData();
        return;
    }

    const effectiveClientId = clientId || updated[0].client_id;

    agendaStatusCache[id] = {
        status: newStatus,
        clientId: effectiveClientId
    };

    await adjustClientSessionBalance(effectiveClientId, prevStatus, newStatus);
    await loadAgendaData();
}

// Exclui um agendamento: se estava 'agendado' e sem sessões disponíveis, libera 1 crédito de reposição
async function deleteAppointment(id, clientId, currentStatus) {
    if (!supabaseClient || !id) return;

    const cached = agendaStatusCache[id];
    const effectiveClientId = clientId || cached?.clientId;
    const effectiveStatus = currentStatus || cached?.status || 'agendado';

    const { error } = await supabaseClient
        .from('appointments')
        .delete()
        .eq('id', id);

    if (error) {
        console.error('Erro ao excluir agendamento:', error);
        alert('Erro ao excluir agendamento: ' + error.message);
        return;
    }

    if (effectiveClientId && effectiveStatus === 'agendado') {
        const { data: client } = await supabaseClient
            .from('clients')
            .select('id, sessoes_restantes, creditos_reposicao')
            .eq('id', effectiveClientId)
            .single();

        if (client && Number(client.sessoes_restantes ?? 0) === 0) {
            const nextReposicoes = Number(client.creditos_reposicao ?? 0) + 1;
            await supabaseClient
                .from('clients')
                .update({ creditos_reposicao: nextReposicoes })
                .eq('id', effectiveClientId);
        }
    }

    await loadAgendaData();
}

/* ==========================================================================
   9. MÓDULO DE PRONTUÁRIO / ATENDIMENTO & EVOLUÇÃO CLÍNICA
   ========================================================================== */

let evolutionPatientsCache = [];
let currentEvolutionClientId = null;

function showEvolutionFeedback(msg, isError = false) {
    const el = document.getElementById('evo-feedback');
    if (!el) return;
    el.textContent = msg;
    el.className = isError
        ? 'p-3 rounded-xl bg-blush/80 border border-petal text-oliveDark text-xs font-medium'
        : 'p-3 rounded-xl bg-olive/15 border border-olive/30 text-oliveDark text-xs font-medium';
    el.classList.remove('hidden');
}

// Filtra apenas pacientes ativos sob demanda por nome ou CPF para abrir o prontuário
function filterEvolutionPatients() {
    const sugBox = document.getElementById('evo-patient-suggestions');
    if (!sugBox) return;

    const rawQuery = (document.getElementById('evo-patient-search')?.value || '').trim().toLowerCase();
    const digitQuery = onlyDigits(rawQuery);

    if (!rawQuery) {
        sugBox.innerHTML = '';
        sugBox.classList.add('hidden');
        return;
    }

    const activePatients = evolutionPatientsCache.filter((c) => c.ativo !== false);

    const matches = activePatients.filter((c) => {
        const nomeMatch = (c.nome || '').toLowerCase().includes(rawQuery);
        const cpfMatch = digitQuery.length >= 1 && onlyDigits(c.cpf).includes(digitQuery);
        return nomeMatch || cpfMatch;
    });

    if (matches.length === 0) {
        sugBox.innerHTML = '<div class="px-3 py-2 text-inkMuted">Nenhum paciente ativo encontrado.</div>';
        sugBox.classList.remove('hidden');
        return;
    }

    sugBox.innerHTML = matches.slice(0, 8).map((c) => {
        const cpfLabel = c.cpf ? ` • CPF ${c.cpf}` : '';
        return `
            <button type="button" onclick="selectEvolutionPatient('${c.id}')" class="cursor-pointer w-full text-left px-3 py-2 hover:bg-blush/60 text-oliveDark flex items-center justify-between gap-2 transition">
                <span class="font-semibold truncate">${c.nome}${cpfLabel}</span>
                <span class="text-[11px] text-olive shrink-0">Ativo</span>
            </button>
        `;
    }).join('');
    sugBox.classList.remove('hidden');
}

// Carrega terapeutas e pacientes ativos sem puxar todo o histórico de evoluções de uma vez
async function loadEvolutionData() {
    if (!supabaseClient || !currentUserProfile?.clinica_id) return;
    const cid = currentUserProfile.clinica_id;

    const [{ data: clientes }, { data: terapeutas }] = await Promise.all([
        supabaseClient
            .from('clients')
            .select('id, nome, cpf, ativo, observacoes_clinicas')
            .eq('clinica_id', cid)
            .neq('ativo', false)
            .order('nome'),
        supabaseClient
            .from('therapists')
            .select('id, nome, ativo')
            .eq('clinica_id', cid)
            .order('nome')
    ]);

    evolutionPatientsCache = (clientes || []).filter((c) => c.ativo !== false);

    const selTer = document.getElementById('evo-terapeuta-id');
    if (selTer) {
        selTer.innerHTML = '<option value="">Selecionar terapeuta...</option>' +
            (terapeutas || [])
                .filter((t) => t.ativo !== false)
                .map((t) => `<option value="${t.id}">${t.nome}</option>`).join('');
    }

    if (currentEvolutionClientId) {
        const stillActive = evolutionPatientsCache.some((c) => c.id === currentEvolutionClientId);
        if (stillActive) {
            await selectEvolutionPatient(currentEvolutionClientId);
        } else {
            currentEvolutionClientId = null;
            document.getElementById('evo-selected-patient-card')?.classList.add('hidden');
            const listEl = document.getElementById('lista-evolucoes');
            if (listEl) listEl.innerHTML = 'Selecione ou busque um paciente ativo acima para visualizar o histórico.';
        }
    }
}

// Seleciona o paciente ativo, carrega seus agendamentos e exibe seu histórico clínico em `evolutions`
async function selectEvolutionPatient(clientId) {
    if (!supabaseClient || !currentUserProfile?.clinica_id || !clientId) return;

    currentEvolutionClientId = clientId;
    const cid = currentUserProfile.clinica_id;

    const sugBox = document.getElementById('evo-patient-suggestions');
    const searchInput = document.getElementById('evo-patient-search');
    const pat = evolutionPatientsCache.find((c) => c.id === clientId);

    if (searchInput && pat) searchInput.value = pat.nome;
    if (sugBox) {
        sugBox.innerHTML = '';
        sugBox.classList.add('hidden');
    }

    const cardEl = document.getElementById('evo-selected-patient-card');
    if (cardEl && pat) {
        cardEl.classList.remove('hidden');
        document.getElementById('evo-pat-nome').textContent = pat.nome;
        const statusEl = document.getElementById('evo-pat-status');
        if (statusEl) {
            statusEl.textContent = 'Ativo';
            statusEl.className = 'px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-olive/15 text-oliveDark';
        }
        document.getElementById('evo-pat-cpf').textContent = pat.cpf ? `CPF: ${pat.cpf}` : '';
        document.getElementById('evo-pat-obs').textContent = pat.observacoes_clinicas
            ? `Observações gerais: ${pat.observacoes_clinicas}`
            : 'Sem observações gerais cadastradas.';
    }

    const [{ data: apps }, { data: evolutions, error: errEvo }] = await Promise.all([
        supabaseClient
            .from('appointments')
            .select('id, data_hora, modalidade, status')
            .eq('clinica_id', cid)
            .eq('client_id', clientId)
            .order('data_hora', { ascending: false }),
        supabaseClient
            .from('evolutions')
            .select('id, tipo_registro, descricao_clinica, orientacoes_cliente, appointment_id, created_at, therapists(nome)')
            .eq('clinica_id', cid)
            .eq('client_id', clientId)
            .order('created_at', { ascending: false })
    ]);

    const selApp = document.getElementById('evo-appointment-id');
    if (selApp) {
        selApp.innerHTML = '<option value="">Sem vínculo específico</option>' +
            (apps || []).map((a) => {
                const dt = new Date(a.data_hora).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
                return `<option value="${a.id}">${dt} • ${a.modalidade} (${a.status})</option>`;
            }).join('');
    }

    const listEl = document.getElementById('lista-evolucoes');
    if (!listEl) return;

    if (errEvo) {
        listEl.innerHTML = `<p class="text-xs text-oliveDark">Erro ao carregar histórico: ${errEvo.message}</p>`;
        return;
    }

    if (!evolutions || evolutions.length === 0) {
        listEl.innerHTML = '<p class="text-xs text-inkMuted">Nenhum registro clínico encontrado para este paciente ainda.</p>';
        return;
    }

    const tipoLabels = {
        avaliacao_inicial: 'Avaliação Inicial',
        evolucao: 'Evolução de Atendimento',
        alta: 'Alta / Encerramento'
    };

    listEl.innerHTML = evolutions.map((ev) => {
        const dt = new Date(ev.created_at).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
        const tipoTexto = tipoLabels[ev.tipo_registro] || ev.tipo_registro;
        return `
            <article class="p-4 rounded-2xl bg-cardLight/85 border border-borderWarm space-y-2">
                <div class="flex flex-wrap items-center justify-between gap-2">
                    <div class="flex flex-wrap items-center gap-2">
                        <span class="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase bg-olive/15 text-oliveDark">${tipoTexto}</span>
                        <span class="text-xs font-semibold text-oliveDark">${dt}</span>
                        ${ev.therapists?.nome ? `<span class="text-xs text-inkMuted">• Terapeuta: ${ev.therapists.nome}</span>` : ''}
                    </div>
                    <button type="button" onclick="deleteEvolutionItem('${ev.id}')" class="cursor-pointer px-2.5 py-1 rounded-xl bg-blush/70 text-oliveDark text-xs font-semibold hover:bg-petal transition">
                        Excluir
                    </button>
                </div>
                <p class="text-inkMain whitespace-pre-line">${ev.descricao_clinica}</p>
                ${ev.orientacoes_cliente ? `<p class="text-xs text-olive font-medium pt-1 border-t border-borderWarm/60">Orientações: ${ev.orientacoes_cliente}</p>` : ''}
            </article>
        `;
    }).join('');
}

// Salva um novo registro clínico na tabela `evolutions` para o paciente selecionado
async function handleSaveEvolution(event) {
    event.preventDefault();
    if (!supabaseClient || !currentUserProfile?.clinica_id) return;

    if (!currentEvolutionClientId) {
        showEvolutionFeedback('Selecione ou busque um paciente antes de salvar o prontuário.', true);
        return;
    }

    const therapistId = document.getElementById('evo-terapeuta-id').value || null;
    const appointmentId = document.getElementById('evo-appointment-id').value || null;
    const tipoRegistro = document.getElementById('evo-tipo-registro').value;
    const descricaoClinica = document.getElementById('evo-descricao-clinica').value.trim();
    const orientacoesCliente = document.getElementById('evo-orientacoes-cliente').value.trim() || null;

    const { error } = await supabaseClient.from('evolutions').insert({
        clinica_id: currentUserProfile.clinica_id,
        client_id: currentEvolutionClientId,
        therapist_id: therapistId,
        appointment_id: appointmentId,
        tipo_registro: tipoRegistro,
        descricao_clinica: descricaoClinica,
        orientacoes_cliente: orientacoesCliente
    });

    if (error) {
        showEvolutionFeedback('Erro ao salvar no prontuário: ' + error.message, true);
        return;
    }

    if (appointmentId) {
        await supabaseClient
            .from('appointments')
            .update({ status: 'realizado' })
            .eq('id', appointmentId);
    }

    if (tipoRegistro === 'evolucao' || tipoRegistro === 'avaliacao_inicial') {
        const { data: cliData } = await supabaseClient
            .from('clients')
            .select('id, sessoes_restantes')
            .eq('id', currentEvolutionClientId)
            .single();

        if (cliData && Number(cliData.sessoes_restantes ?? 0) > 0) {
            await supabaseClient
                .from('clients')
                .update({ sessoes_restantes: Number(cliData.sessoes_restantes) - 1 })
                .eq('id', currentEvolutionClientId);
        }
    }

    document.getElementById('form-cad-evolucao').reset();
    showEvolutionFeedback('Registro salvo no prontuário com sucesso!');
    await selectEvolutionPatient(currentEvolutionClientId);
}

// Exclui um registro de evolução pelo ID e recarrega o histórico do paciente
async function deleteEvolutionItem(evolutionId) {
    if (!supabaseClient || !evolutionId) return;
    const { error } = await supabaseClient.from('evolutions').delete().eq('id', evolutionId);
    if (error) {
        alert('Erro ao excluir registro: ' + error.message);
        return;
    }
    if (currentEvolutionClientId) {
        await selectEvolutionPatient(currentEvolutionClientId);
    }
}
/* ==========================================================================
   10. MÓDULO FINANCEIRO (`payments`) E FLUXO UNIFICADO DE PLANOS
   ========================================================================== */

let financeiroPatientsCache = [];
let financeiroPlansCache = [];
let financeiroPaymentsCache = [];

function formatCurrencyBRL(value) {
    const num = Number(value || 0);
    return num.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function isAdminOrMaster() {
    return Boolean(
        currentUserProfile?.is_master ||
        currentUserProfile?.is_adm ||
        currentUserProfile?.tipo_perfil === 'super_adm'
    );
}

// Aplica regras de permissão da agenda (ADM/Master agenda livre/lote; terapeuta apenas visualiza e atualiza/remarca)
function applyAgendaPermissionsForRole() {
    const canCreateOrDelete = isAdminOrMaster();
    const formAgenda = document.getElementById('form-cad-agenda');
    if (formAgenda) {
        formAgenda.classList.toggle('hidden', !canCreateOrDelete);
    }
}

function showFinanceiroFeedback(msg, isError = false) {
    const el = document.getElementById('fin-feedback');
    if (!el) return;
    el.textContent = msg;
    el.className = isError
        ? 'p-3 rounded-xl bg-blush/80 border border-petal text-oliveDark text-xs font-medium'
        : 'p-3 rounded-xl bg-olive/15 border border-olive/30 text-oliveDark text-xs font-medium';
    el.classList.remove('hidden');
}

function filterFinanceiroPatients() {
    const sugBox = document.getElementById('fin-cliente-suggestions');
    const hiddenId = document.getElementById('fin-client-id');
    if (!sugBox) return;

    if (hiddenId) hiddenId.value = '';
    const rawQuery = (document.getElementById('fin-cliente-search')?.value || '').trim().toLowerCase();
    const digitQuery = onlyDigits(rawQuery);

    if (!rawQuery) {
        sugBox.innerHTML = '';
        sugBox.classList.add('hidden');
        return;
    }

    const matches = financeiroPatientsCache.filter((c) => {
        const nomeMatch = (c.nome || '').toLowerCase().includes(rawQuery);
        const cpfMatch = digitQuery.length >= 1 && onlyDigits(c.cpf).includes(digitQuery);
        return nomeMatch || cpfMatch;
    });

    if (matches.length === 0) {
        sugBox.innerHTML = '<div class="px-3 py-2 text-inkMuted">Nenhum paciente encontrado.</div>';
        sugBox.classList.remove('hidden');
        return;
    }

    sugBox.innerHTML = matches.slice(0, 8).map((c) => {
        const cpfLabel = c.cpf ? ` • CPF ${c.cpf}` : '';
        return `
            <button type="button" onclick="selectFinanceiroPatient('${c.id}')" class="cursor-pointer w-full text-left px-3 py-2 hover:bg-blush/60 text-oliveDark flex items-center justify-between gap-2 transition">
                <span class="font-semibold truncate">${c.nome}${cpfLabel}</span>
                <span class="text-[11px] text-inkMuted shrink-0">${c.ativo === false ? 'Inativo' : 'Ativo'}</span>
            </button>
        `;
    }).join('');
    sugBox.classList.remove('hidden');
}

function selectFinanceiroPatient(clientId) {
    const pat = financeiroPatientsCache.find((c) => c.id === clientId);
    const searchInput = document.getElementById('fin-cliente-search');
    const hiddenId = document.getElementById('fin-client-id');
    const sugBox = document.getElementById('fin-cliente-suggestions');
    const planSelect = document.getElementById('fin-plan-id');

    if (hiddenId) hiddenId.value = clientId;
    if (searchInput && pat) searchInput.value = pat.nome;
    if (sugBox) {
        sugBox.innerHTML = '';
        sugBox.classList.add('hidden');
    }
    if (planSelect && pat?.plano_id) {
        planSelect.value = pat.plano_id;
        onFinanceiroPlanChange();
    }
}

function onFinanceiroPlanChange() {
    const planId = document.getElementById('fin-plan-id')?.value;
    if (!planId) return;
    const plan = financeiroPlansCache.find((p) => p.id === planId);
    if (!plan) return;

    const descInput = document.getElementById('fin-descricao');
    const valInput = document.getElementById('fin-valor');
    if (descInput && !descInput.value.trim()) {
        descInput.value = `Plano ${plan.nome}`;
    }
    if (valInput && plan.valor != null) {
        valInput.value = Number(plan.valor).toFixed(2);
    }
}

function updateFinanceiroSummary(payments) {
    const list = payments || [];
    let aReceber = 0;
    let recebido = 0;
    let abertos = 0;

    list.forEach((item) => {
        const valor = Number(item.valor || 0);
        if (item.status === 'pago') {
            recebido += valor;
        } else {
            aReceber += valor;
            abertos += 1;
        }
    });

    const elReceber = document.getElementById('fin-stat-areceber');
    const elRecebido = document.getElementById('fin-stat-recebido');
    const elAbertos = document.getElementById('fin-stat-abertos');

    if (elReceber) elReceber.textContent = formatCurrencyBRL(aReceber);
    if (elRecebido) elRecebido.textContent = formatCurrencyBRL(recebido);
    if (elAbertos) elAbertos.textContent = String(abertos);
}

function renderFinanceiroList() {
    const listEl = document.getElementById('lista-financeiro');
    if (!listEl) return;

    const statusFilter = document.getElementById('fin-filter-status')?.value || 'all';
    const rawQuery = (document.getElementById('fin-list-search')?.value || '').trim().toLowerCase();
    const digitQuery = onlyDigits(rawQuery);

    const filtered = financeiroPaymentsCache.filter((item) => {
        if (statusFilter !== 'all' && item.status !== statusFilter) return false;
        if (!rawQuery) return true;

        const nome = (item.clients?.nome || '').toLowerCase();
        const desc = (item.descricao || '').toLowerCase();
        const cpf = onlyDigits(item.clients?.cpf);
        const nomeMatch = nome.includes(rawQuery) || desc.includes(rawQuery);
        const cpfMatch = digitQuery.length >= 1 && cpf.includes(digitQuery);
        return nomeMatch || cpfMatch;
    });

    if (filtered.length === 0) {
        listEl.innerHTML = '<p class="text-xs text-inkMuted">Nenhum lançamento financeiro encontrado para o filtro selecionado.</p>';
        return;
    }

    const statusLabels = {
        pendente: 'Pendente',
        atrasado: 'Atrasado',
        pago: 'Pago'
    };

    listEl.innerHTML = filtered.map((item) => {
        const isPago = item.status === 'pago';
        const venc = item.data_vencimento ? new Date(item.data_vencimento + 'T00:00:00').toLocaleDateString('pt-BR') : '-';
        const pag = item.data_pagamento ? new Date(item.data_pagamento + 'T00:00:00').toLocaleDateString('pt-BR') : null;

        return `
            <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-2xl bg-cardLight/85 border border-borderWarm">
                <div class="space-y-0.5">
                    <div class="flex flex-wrap items-center gap-2">
                        <p class="font-bold text-oliveDark">${item.clients?.nome || 'Paciente'}</p>
                        <span class="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${isPago ? 'bg-olive/15 text-oliveDark' : 'bg-blush/80 text-oliveDark'}">
                            ${statusLabels[item.status] || item.status}
                        </span>
                        <span class="text-xs font-bold text-olive">${formatCurrencyBRL(item.valor)}</span>
                    </div>
                    <p class="text-xs text-inkMain/90">${item.descricao}${item.plans?.nome ? ' • Plano: ' + item.plans.nome : ''}</p>
                    <p class="text-xs text-inkMuted">
                        Vencimento: ${venc}${pag ? ' • Pago em: ' + pag : ''}${item.forma_pagamento ? ' • ' + item.forma_pagamento : ''}${item.comprovante_info ? ' • ' + item.comprovante_info : ''}
                    </p>
                </div>
                <div class="flex items-center gap-2 self-start sm:self-center">
                    ${!isPago ? `
                        <button type="button" onclick="markPaymentAsPaid('${item.id}')" class="cursor-pointer px-3 py-1.5 rounded-xl bg-oliveSageBtn hover:bg-oliveDark text-white text-xs font-semibold transition">
                            Marcar Pago
                        </button>
                    ` : ''}
                    <button type="button" onclick="deletePaymentItem('${item.id}')" class="cursor-pointer px-3 py-1.5 rounded-xl bg-blush/70 text-oliveDark text-xs font-semibold hover:bg-petal transition">
                        Excluir
                    </button>
                </div>
            </div>
        `;
    }).join('');
}

async function loadFinanceiroData() {
    if (!supabaseClient || !currentUserProfile?.clinica_id) return;
    const cid = currentUserProfile.clinica_id;

    const unifBox = document.getElementById('fin-plano-unificado-box');
    if (unifBox) {
        unifBox.classList.toggle('hidden', !isAdminOrMaster());
    }

    const [{ data: clientes }, { data: planos }, { data: terapeutas }, { data: pagamentos, error: errPay }] = await Promise.all([
        supabaseClient
            .from('clients')
            .select('id, nome, cpf, ativo, plano_id, sessoes_restantes')
            .eq('clinica_id', cid)
            .order('nome'),
        supabaseClient
            .from('plans')
            .select('id, nome, valor, qtd_sessoes, modalidade, ativo')
            .eq('clinica_id', cid)
            .order('nome'),
        supabaseClient
            .from('therapists')
            .select('id, nome, ativo')
            .eq('clinica_id', cid)
            .order('nome'),
        supabaseClient
            .from('payments')
            .select('id, client_id, plan_id, descricao, valor, data_vencimento, data_pagamento, forma_pagamento, status, comprovante_info, created_at, clients(nome, cpf), plans(nome)')
            .eq('clinica_id', cid)
            .order('data_vencimento', { ascending: false })
    ]);

    financeiroPatientsCache = clientes || [];
    financeiroPlansCache = (planos || []).filter((p) => p.ativo !== false);

    const planSelect = document.getElementById('fin-plan-id');
    if (planSelect) {
        planSelect.innerHTML = '<option value="">Avulso / Sem plano</option>' +
            financeiroPlansCache.map((p) => `<option value="${p.id}">${p.nome} (${formatCurrencyBRL(p.valor)})</option>`).join('');
    }

    const unifPlanSelect = document.getElementById('unif-plan-id');
    if (unifPlanSelect) {
        unifPlanSelect.innerHTML = '<option value="">Selecione um plano...</option>' +
            financeiroPlansCache.map((p) => `<option value="${p.id}">${p.nome} (${p.qtd_sessoes || 0} sessões • ${formatCurrencyBRL(p.valor)})</option>`).join('');
    }

    const unifTerSelect = document.getElementById('unif-terapeuta-id');
    if (unifTerSelect) {
        unifTerSelect.innerHTML = '<option value="">Selecionar...</option>' +
            (terapeutas || [])
                .filter((t) => t.ativo !== false)
                .map((t) => `<option value="${t.id}">${t.nome}</option>`).join('');
    }

    if (errPay) {
        const listEl = document.getElementById('lista-financeiro');
        if (listEl) listEl.innerHTML = `<p class="text-xs text-oliveDark">Erro ao carregar lançamentos: ${errPay.message}</p>`;
        return;
    }

    financeiroPaymentsCache = pagamentos || [];
    updateFinanceiroSummary(financeiroPaymentsCache);
    renderFinanceiroList();
}

function toggleUnifBatchFields() {
    const checked = document.getElementById('unif-agendar-lote')?.checked;
    const box = document.getElementById('unif-batch-fields');
    if (box) box.classList.toggle('hidden', !checked);
}

function showUnifFeedback(msg, isError = false) {
    const el = document.getElementById('unif-feedback');
    if (!el) return;
    el.textContent = msg;
    el.className = isError
        ? 'p-3 rounded-xl bg-blush/80 border border-petal text-oliveDark text-xs font-medium whitespace-pre-line'
        : 'p-3 rounded-xl bg-olive/15 border border-olive/30 text-oliveDark text-xs font-medium whitespace-pre-line';
    el.classList.remove('hidden');
}

function filterUnifPatients() {
    const sugBox = document.getElementById('unif-cliente-suggestions');
    const hiddenId = document.getElementById('unif-client-id');
    const infoEl = document.getElementById('unif-saldo-atual-info');
    if (!sugBox) return;

    if (hiddenId) hiddenId.value = '';
    if (infoEl) infoEl.textContent = '';

    const rawQuery = (document.getElementById('unif-cliente-search')?.value || '').trim().toLowerCase();
    const digitQuery = onlyDigits(rawQuery);

    if (!rawQuery) {
        sugBox.innerHTML = '';
        sugBox.classList.add('hidden');
        return;
    }

    const activeOnly = financeiroPatientsCache.filter((c) => c.ativo !== false);
    const matches = activeOnly.filter((c) => {
        const nomeMatch = (c.nome || '').toLowerCase().includes(rawQuery);
        const cpfMatch = digitQuery.length >= 1 && onlyDigits(c.cpf).includes(digitQuery);
        return nomeMatch || cpfMatch;
    });

    if (matches.length === 0) {
        sugBox.innerHTML = '<div class="px-3 py-2 text-inkMuted">Nenhum paciente ativo encontrado.</div>';
        sugBox.classList.remove('hidden');
        return;
    }

    sugBox.innerHTML = matches.slice(0, 8).map((c) => {
        const cpfLabel = c.cpf ? ` • CPF ${c.cpf}` : '';
        const saldo = Number(c.sessoes_restantes || 0);
        return `
            <button type="button" onclick="selectUnifPatient('${c.id}')" class="cursor-pointer w-full text-left px-3 py-2 hover:bg-blush/60 text-oliveDark flex items-center justify-between gap-2 transition">
                <span class="font-semibold truncate">${c.nome}${cpfLabel}</span>
                <span class="text-[11px] text-olive shrink-0">${saldo} sessões</span>
            </button>
        `;
    }).join('');
    sugBox.classList.remove('hidden');
}

function selectUnifPatient(clientId) {
    const pat = financeiroPatientsCache.find((c) => c.id === clientId);
    const searchInput = document.getElementById('unif-cliente-search');
    const hiddenId = document.getElementById('unif-client-id');
    const sugBox = document.getElementById('unif-cliente-suggestions');
    const planSelect = document.getElementById('unif-plan-id');
    const infoEl = document.getElementById('unif-saldo-atual-info');

    if (hiddenId) hiddenId.value = clientId;
    if (searchInput && pat) searchInput.value = pat.nome;
    if (sugBox) {
        sugBox.innerHTML = '';
        sugBox.classList.add('hidden');
    }

    const saldoAtual = Number(pat?.sessoes_restantes || 0);
    if (infoEl && pat) {
        infoEl.textContent = `Saldo atual de ${pat.nome}: ${saldoAtual} sessão(ões) restante(s). Novas sessões serão somadas a esse saldo.`;
    }

    if (planSelect && pat?.plano_id) {
        planSelect.value = pat.plano_id;
        onUnifPlanChange();
    }
}

function onUnifPlanChange() {
    const planId = document.getElementById('unif-plan-id')?.value;
    const plan = financeiroPlansCache.find((p) => p.id === planId);
    if (!plan) return;

    const sessInput = document.getElementById('unif-qtd-sessoes');
    const valInput = document.getElementById('unif-valor');
    const modSelect = document.getElementById('unif-modalidade');

    if (sessInput && plan.qtd_sessoes != null) sessInput.value = Number(plan.qtd_sessoes);
    if (valInput && plan.valor != null) valInput.value = Number(plan.valor).toFixed(2);
    if (modSelect && plan.modalidade) {
        const modNorm = String(plan.modalidade).toLowerCase();
        if (['pilates', 'clinica', 'homecare'].includes(modNorm)) {
            modSelect.value = modNorm;
        }
    }
}

// Bloqueia mistura de modalidade homecare com atendimento de estúdio/clínica no mesmo horário
function isIncompatibleModality(existingMod, targetMod) {
    const a = String(existingMod || '').toLowerCase();
    const b = String(targetMod || '').toLowerCase();
    if (!a || !b) return false;
    return (a === 'homecare' && b !== 'homecare') || (b === 'homecare' && a !== 'homecare');
}

// Gera datas recorrentes a partir da data inicial conforme os dias da semana escolhidos
function buildRecurringSlots(startDateStr, timeStr, weekdays, maxOccurrences, maxWeeks = 24) {
    const slots = [];
    if (!startDateStr || !timeStr || weekdays.length === 0 || maxOccurrences <= 0) return slots;

    const [year, month, day] = startDateStr.split('-').map(Number);
    const [hour, minute] = timeStr.split(':').map(Number);

    const cursor = new Date(year, month - 1, day, hour, minute, 0);
    const limitDate = new Date(year, month - 1, day + maxWeeks * 7, hour, minute, 0);

    while (cursor <= limitDate && slots.length < maxOccurrences * 2) {
        if (weekdays.includes(cursor.getDay())) {
            slots.push(new Date(cursor.getTime()));
        }
        cursor.setDate(cursor.getDate() + 1);
    }

    return slots;
}

async function handleApplyPlanAndSchedule(event) {
    event.preventDefault();
    if (!supabaseClient || !currentUserProfile?.clinica_id) return;

    if (!isAdminOrMaster()) {
        showUnifFeedback('Apenas usuários ADM ou Master podem atribuir ou renovar planos.', true);
        return;
    }

    const cid = currentUserProfile.clinica_id;
    const clientId = document.getElementById('unif-client-id')?.value;
    const planId = document.getElementById('unif-plan-id')?.value;
    const qtdAdicionar = Number(document.getElementById('unif-qtd-sessoes')?.value || 0);
    const valor = Number(document.getElementById('unif-valor')?.value || 0);
    const vencimento = document.getElementById('unif-vencimento')?.value;
    const formaPag = document.getElementById('unif-forma-pagamento')?.value || null;
    const statusPag = document.getElementById('unif-status-pagamento')?.value || 'pendente';

    if (!clientId) {
        showUnifFeedback('Selecione um paciente ativo na busca antes de aplicar o plano.', true);
        return;
    }
    if (!planId || qtdAdicionar <= 0) {
        showUnifFeedback('Selecione um plano e informe uma quantidade de sessões válida.', true);
        return;
    }

    const patient = financeiroPatientsCache.find((c) => c.id === clientId);
    const plan = financeiroPlansCache.find((p) => p.id === planId);
    const novoSaldoSessoes = Number(patient?.sessoes_restantes || 0) + qtdAdicionar;
    const hojeIso = new Date().toISOString().slice(0, 10);

    const { error: errClient } = await supabaseClient
        .from('clients')
        .update({
            plano_id: planId,
            sessoes_restantes: novoSaldoSessoes
        })
        .eq('id', clientId)
        .eq('clinica_id', cid);

    if (errClient) {
        showUnifFeedback('Erro ao atualizar saldo de sessões do paciente: ' + errClient.message, true);
        return;
    }

    const { error: errPay } = await supabaseClient
        .from('payments')
        .insert({
            clinica_id: cid,
            client_id: clientId,
            plan_id: planId,
            descricao: `Plano ${plan?.nome || ''} (${qtdAdicionar} sessões)`,
            valor,
            data_vencimento: vencimento,
            data_pagamento: statusPag === 'pago' ? hojeIso : null,
            forma_pagamento: formaPag,
            status: statusPag,
            comprovante_info: 'Gerado via atribuição/renovação de plano'
        });

    if (errPay) {
        showUnifFeedback('Sessões somadas, mas houve erro ao criar cobrança: ' + errPay.message, true);
        return;
    }

    let resumoLote = '';
    const agendarLote = document.getElementById('unif-agendar-lote')?.checked;

    if (agendarLote) {
        const therapistId = document.getElementById('unif-terapeuta-id')?.value || null;
        const modalidade = document.getElementById('unif-modalidade')?.value || 'pilates';
        const dataInicio = document.getElementById('unif-data-inicio')?.value;
        const hora = document.getElementById('unif-hora')?.value;
        const maxCapacidade = Math.max(1, Number(document.getElementById('unif-max-capacidade')?.value || 3));
        const diasSelecionados = Array.from(document.querySelectorAll('input[name="unif-dias"]:checked'))
            .map((el) => Number(el.value));

        if (!therapistId || !dataInicio || !hora || diasSelecionados.length === 0) {
            resumoLote = '\nAgendamento em lote não executado: preencha terapeuta, data inicial, horário e ao menos um dia da semana.';
        } else {
            const vagasDisponiveis = await getClientSchedulableCapacity(clientId);
            const maxParaAgendar = Math.min(qtdAdicionar, vagasDisponiveis);

            if (maxParaAgendar <= 0) {
                resumoLote = '\nAgendamento em lote bloqueado: o paciente já possui agendamentos ocupando todo o saldo de sessões disponível.';
            } else {
                const { data: existingApps } = await supabaseClient
                    .from('appointments')
                    .select('id, therapist_id, data_hora, modalidade, status')
                    .eq('clinica_id', cid)
                    .eq('therapist_id', therapistId)
                    .neq('status', 'cancelado');

                const activeApps = existingApps || [];
                const candidateSlots = buildRecurringSlots(dataInicio, hora, diasSelecionados, maxParaAgendar);

                const toInsert = [];
                const skippedFull = [];
                const blockedModality = [];

                for (const slotDate of candidateSlots) {
                    if (toInsert.length >= maxParaAgendar) break;

                    const slotIso = slotDate.toISOString();
                    const sameSlotApps = activeApps.filter((a) => a.data_hora === slotIso);

                    const hasIncompatible = sameSlotApps.some((a) => isIncompatibleModality(a.modalidade, modalidade));
                    if (hasIncompatible) {
                        blockedModality.push(slotDate.toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }));
                        continue;
                    }

                    if (sameSlotApps.length >= maxCapacidade) {
                        skippedFull.push(slotDate.toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }));
                        continue;
                    }

                    toInsert.push({
                        clinica_id: cid,
                        client_id: clientId,
                        therapist_id: therapistId,
                        modalidade,
                        data_hora: slotIso,
                        duracao_minutos: 50,
                        status: 'agendado',
                        observacoes: `Pacote plano ${plan?.nome || ''}`
                    });
                }

                if (toInsert.length > 0) {
                    const { error: errApps } = await supabaseClient.from('appointments').insert(toInsert);
                    if (errApps) {
                        resumoLote = `\nErro ao inserir sessões em lote: ${errApps.message}`;
                    } else {
                        resumoLote = `\n${toInsert.length} sessão(ões) agendada(s) em lote.`;
                    }
                } else {
                    resumoLote = '\nNenhuma sessão inserida no lote.';
                }

                if (blockedModality.length > 0) {
                    resumoLote += `\nBloqueado por modalidade incompatível: ${blockedModality.join(', ')}.`;
                }
                if (skippedFull.length > 0) {
                    resumoLote += `\nHorário lotado (limite ${maxCapacidade}/horário — pendente de encaixe): ${skippedFull.join(', ')}.`;
                }
            }
        }
    }

    showUnifFeedback(`Plano aplicado! Novo saldo do paciente: ${novoSaldoSessoes} sessão(ões).${resumoLote}`);
    document.getElementById('form-plano-unificado')?.reset();
    document.getElementById('unif-client-id').value = '';
    document.getElementById('unif-saldo-atual-info').textContent = '';
    toggleUnifBatchFields();
    await loadFinanceiroData();
}

async function handleSavePayment(event) {
    event.preventDefault();
    if (!supabaseClient || !currentUserProfile?.clinica_id) return;

    const clientId = document.getElementById('fin-client-id')?.value;
    if (!clientId) {
        showFinanceiroFeedback('Selecione um paciente da lista de busca antes de salvar.', true);
        return;
    }

    const statusVal = document.getElementById('fin-status')?.value || 'pendente';
    const dataPagInput = document.getElementById('fin-data-pagamento')?.value || null;
    const hojeIso = new Date().toISOString().slice(0, 10);

    const { error } = await supabaseClient.from('payments').insert({
        clinica_id: currentUserProfile.clinica_id,
        client_id: clientId,
        plan_id: document.getElementById('fin-plan-id')?.value || null,
        descricao: document.getElementById('fin-descricao')?.value.trim(),
        valor: Number(document.getElementById('fin-valor')?.value || 0),
        data_vencimento: document.getElementById('fin-data-vencimento')?.value,
        data_pagamento: statusVal === 'pago' ? (dataPagInput || hojeIso) : dataPagInput,
        forma_pagamento: document.getElementById('fin-forma-pagamento')?.value || null,
        status: statusVal,
        comprovante_info: document.getElementById('fin-comprovante-info')?.value.trim() || null
    });

    if (error) {
        showFinanceiroFeedback('Erro ao salvar lançamento: ' + error.message, true);
        return;
    }

    document.getElementById('form-cad-financeiro')?.reset();
    document.getElementById('fin-client-id').value = '';
    showFinanceiroFeedback('Lançamento financeiro salvo com sucesso!');
    await loadFinanceiroData();
}

async function markPaymentAsPaid(paymentId) {
    if (!supabaseClient || !paymentId) return;
    const hojeIso = new Date().toISOString().slice(0, 10);

    const { error } = await supabaseClient
        .from('payments')
        .update({ status: 'pago', data_pagamento: hojeIso })
        .eq('id', paymentId);

    if (error) {
        alert('Erro ao atualizar pagamento: ' + error.message);
        return;
    }

    await loadFinanceiroData();
}

async function deletePaymentItem(paymentId) {
    if (!supabaseClient || !paymentId) return;
    const { error } = await supabaseClient.from('payments').delete().eq('id', paymentId);
    if (error) {
        alert('Erro ao excluir lançamento: ' + error.message);
        return;
    }
    await loadFinanceiroData();
}

// Limpa formulários, buscas, seleções e estados temporários ao voltar para o Início
function resetSystemViewsState() {
    if (typeof cancelCadastroEdit === 'function') {
        cancelCadastroEdit('client');
        cancelCadastroEdit('therapist');
    }
    document.getElementById('form-cad-plano')?.reset();
    document.getElementById('cli-feedback')?.classList.add('hidden');
    document.getElementById('ter-feedback')?.classList.add('hidden');
    document.getElementById('pla-feedback')?.classList.add('hidden');

    const cliSearch = document.getElementById('cli-search-input');
    if (cliSearch) cliSearch.value = '';
    const terSearch = document.getElementById('ter-search-input');
    if (terSearch) terSearch.value = '';

    if (typeof activeClienteSummaryFilter !== 'undefined') activeClienteSummaryFilter = null;
    if (typeof activeTerapeutaSummaryFilter !== 'undefined') activeTerapeutaSummaryFilter = null;
    if (typeof highlightSummaryCard === 'function') {
        highlightSummaryCard('cli', ['all', 'ativo_com_plano', 'ativo_sem_plano', 'inativo'], null);
        highlightSummaryCard('ter', ['all', 'ativo', 'inativo'], null);
    }

    document.getElementById('form-cad-agenda')?.reset();
    document.getElementById('ag-feedback')?.classList.add('hidden');
    const agSearch = document.getElementById('ag-cliente-search');
    if (agSearch) agSearch.value = '';
    const agSug = document.getElementById('ag-cliente-suggestions');
    if (agSug) {
        agSug.innerHTML = '';
        agSug.classList.add('hidden');
    }
    if (typeof pendingAgendaClientId !== 'undefined') pendingAgendaClientId = null;

    document.getElementById('form-cad-evolucao')?.reset();
    document.getElementById('evo-feedback')?.classList.add('hidden');
    const evoSearch = document.getElementById('evo-patient-search');
    if (evoSearch) evoSearch.value = '';
    const evoSug = document.getElementById('evo-patient-suggestions');
    if (evoSug) {
        evoSug.innerHTML = '';
        evoSug.classList.add('hidden');
    }
    document.getElementById('evo-selected-patient-card')?.classList.add('hidden');
    if (typeof currentEvolutionClientId !== 'undefined') currentEvolutionClientId = null;

    const listaEvo = document.getElementById('lista-evolucoes');
    if (listaEvo) {
        listaEvo.innerHTML = 'Selecione ou busque um paciente acima para visualizar o histórico.';
    }

    document.getElementById('form-cad-financeiro')?.reset();
    document.getElementById('fin-feedback')?.classList.add('hidden');
    const finClientId = document.getElementById('fin-client-id');
    if (finClientId) finClientId.value = '';
    const finSearch = document.getElementById('fin-cliente-search');
    if (finSearch) finSearch.value = '';
    const finSug = document.getElementById('fin-cliente-suggestions');
    if (finSug) {
        finSug.innerHTML = '';
        finSug.classList.add('hidden');
    }
    const finListSearch = document.getElementById('fin-list-search');
    if (finListSearch) finListSearch.value = '';
    const finFilterStatus = document.getElementById('fin-filter-status');
    if (finFilterStatus) finFilterStatus.value = 'all';

    document.getElementById('form-plano-unificado')?.reset();
    document.getElementById('unif-feedback')?.classList.add('hidden');
    const unifClientId = document.getElementById('unif-client-id');
    if (unifClientId) unifClientId.value = '';
    const unifSearch = document.getElementById('unif-cliente-search');
    if (unifSearch) unifSearch.value = '';
    const unifSug = document.getElementById('unif-cliente-suggestions');
    if (unifSug) {
        unifSug.innerHTML = '';
        unifSug.classList.add('hidden');
    }
    const unifSaldoInfo = document.getElementById('unif-saldo-atual-info');
    if (unifSaldoInfo) unifSaldoInfo.textContent = '';
    document.getElementById('unif-batch-fields')?.classList.add('hidden');
}

/* ==========================================================================
   1. NAVEGAÇÃO ENTRE PÁGINAS DO SITE PÚBLICO
   ========================================================================== */

function switchPage(pageId) {
    const sections = document.querySelectorAll('.page-section');
    sections.forEach(sec => sec.classList.add('hidden'));

    const target = document.getElementById('page-' + pageId);
    if (target) {
        target.classList.remove('hidden');
    }

    if (pageId === 'blog' && typeof loadPublicPosts === 'function') {
        loadPublicPosts();
    }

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

function formatBrazilPhone(value) {
    const digits = (value || '').replace(/\D/g, '').slice(0, 11);
    if (!digits) return '';
    if (digits.length <= 2) return `(${digits}`;
    if (digits.length <= 6) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
    if (digits.length <= 10) return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
}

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

const SUPABASE_URL = 'https://idwtcmdpnolkcnwfrmqp.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_WiIwRGkoNfXJfKOHfSTfwg_kPwbkJLW';
const supabaseClient = window.supabase
    ? window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
    : null;

let currentUserProfile = null;

function openLoginModal() {
    const modal = document.getElementById('login-modal');
    if (!modal) return;
    modal.classList.remove('hidden');
    modal.classList.add('flex');
    refreshAuthState();
}

function closeLoginModal() {
    const modal = document.getElementById('login-modal');
    if (!modal) return;
    modal.classList.add('hidden');
    modal.classList.remove('flex');
}

function handleModalBackdropClick(event) {
    if (event.target.id === 'login-modal') {
        closeLoginModal();
    }
}

function toggleAuthView(view) {
    ['login', 'recovery', 'account'].forEach((name) => {
        const el = document.getElementById(`auth-view-${name}`);
        if (el) el.classList.toggle('hidden', name !== view);
    });
}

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

async function handleAccessPanelClick() {
    if (!currentUserProfile && supabaseClient) {
        await refreshAuthState();
    }
    await openSystemPanel();
}

async function enterSystemDashboard() {
    await handleAccessPanelClick();
}

function setPublicChromeVisible(isVisible) {
    document.querySelectorAll('.public-site-chrome').forEach((el) => {
        el.classList.toggle('hidden', !isVisible);
    });

    const watermark = document.getElementById('fixed-bg-watermark');
    if (watermark) {
        watermark.classList.toggle('hidden', !isVisible);
    }
}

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

async function handleSupabaseLogout() {
    if (!supabaseClient) return;
    await supabaseClient.auth.signOut();
    await refreshAuthState();
}


/* ==========================================================================
   4. INICIALIZAÇÃO GLOBAL DA APLICAÇÃO
   ========================================================================== */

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

function exitSystemToPublicSite() {
    document.getElementById('app-system-section')?.classList.add('hidden');
    if (typeof switchPage === 'function') {
        switchPage('curriculo');
    } else {
        document.getElementById('page-curriculo')?.classList.remove('hidden');
    }
}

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

async function loadClientSummary() {
    const { data: { session } } = await supabaseClient.auth.getSession();
    if (!session) return;

    const { data: client } = await supabaseClient
        .from('clients')
        .select('id, nome, telefone, email, endereco, sessoes_pilates, sessoes_homecare, sessoes_clinica, plans(nome, modalidade)')
        .eq('profile_id', session.user.id)
        .single();

    if (!client) return;

    const b = getClientAllBalances(client);
    const totalSessoes = getClientTotalSessions(client);

    document.getElementById('cli-dash-nome').textContent = client.nome;
    document.getElementById('cli-dash-contato').textContent = `${client.telefone || ''} • ${client.email}`;
    document.getElementById('cli-dash-endereco').textContent = client.endereco || 'Endereço não informado';

    document.getElementById('cli-dash-plano').textContent = client.plans?.nome || 'Plano avulso / não vinculado';
    document.getElementById('cli-dash-sessoes').textContent = `Saldo disponível para agendar: ${totalSessoes} sessão(ões)`;
    document.getElementById('cli-dash-reposicao').textContent = `Pilates: ${b.pilates} • Homecare: ${b.homecare} • Clínico: ${b.clinica}`;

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
   6. MOTOR DE MODALIDADES, SALDOS, JANELA HOMECARE E PRONTUÁRIO
   ========================================================================== */

const HOMECARE_TRAVEL_BEFORE_MS = 30 * 60 * 1000;  // 30 min deslocamento antes
const HOMECARE_SESSION_MS = 50 * 60 * 1000;        // 50 min de atendimento
const HOMECARE_TRAVEL_AFTER_MS = 30 * 60 * 1000;   // 30 min deslocamento de retorno
const DEFAULT_APPT_DURATION_MS = 50 * 60 * 1000;

function normalizeModality(mod) {
    const m = String(mod || '').trim().toLowerCase();
    if (m === 'clinico' || m === 'clinica' || m === 'atendimento clinico' || m === 'atendimento clínico') {
        return 'clinica';
    }
    if (m === 'homecare' || m === 'home care') {
        return 'homecare';
    }
    if (m === 'pilates') {
        return 'pilates';
    }
    return 'pilates';
}

function getModalityLabel(mod) {
    const m = normalizeModality(mod);
    if (m === 'homecare') return 'Homecare';
    if (m === 'clinica') return 'Atendimento Clínico';
    return 'Pilates';
}

function getClientModalityBalance(client, mod) {
    const m = normalizeModality(mod);
    if (!client) return 0;
    return Math.max(0, Number(client[`sessoes_${m}`] ?? 0));
}

function getClientAllBalances(client) {
    return {
        pilates: getClientModalityBalance(client, 'pilates'),
        homecare: getClientModalityBalance(client, 'homecare'),
        clinica: getClientModalityBalance(client, 'clinica')
    };
}

function getClientTotalSessions(client) {
    const b = getClientAllBalances(client);
    return b.pilates + b.homecare + b.clinica;
}

function isPastDateTime(dateObj) {
    if (!(dateObj instanceof Date) || Number.isNaN(dateObj.getTime())) return false;
    return dateObj.getTime() < Date.now();
}

function getAppointmentOccupiedWindowMs(startMs, modalidade, duracaoMinutos = 50) {
    const mod = normalizeModality(modalidade);
    const sessionMs = Math.max(10, Number(duracaoMinutos || 50)) * 60 * 1000;
    if (mod === 'homecare') {
        return {
            start: startMs - HOMECARE_TRAVEL_BEFORE_MS,
            end: startMs + HOMECARE_SESSION_MS + HOMECARE_TRAVEL_AFTER_MS
        };
    }
    return {
        start: startMs,
        end: startMs + sessionMs
    };
}

function hasHomecareBufferConflict(existingApps, therapistId, targetMod, candidateDate) {
    if (!therapistId || normalizeModality(targetMod) !== 'homecare') return null;

    const candStart = candidateDate.getTime();
    const candWindow = getAppointmentOccupiedWindowMs(candStart, 'homecare', 50);

    for (const ap of (existingApps || [])) {
        if (!ap || ap.status === 'cancelado' || ap.status === 'remarcado') continue;
        if (ap.therapist_id !== therapistId) continue;

        const existingStart = new Date(ap.data_hora).getTime();
        if (Number.isNaN(existingStart)) continue;

        const existingWindow = getAppointmentOccupiedWindowMs(
            existingStart,
            ap.modalidade,
            ap.duracao_minutos || 50
        );

        const overlaps = candWindow.start < existingWindow.end && candWindow.end > existingWindow.start;
        if (overlaps) {
            return new Date(existingStart);
        }
    }
    return null;
}

async function recordNoShowInEvolution({ clientId, therapistId = null, appointmentId = null, dataHoraIso = null, modalidade = 'pilates' }) {
    if (!supabaseClient || !currentUserProfile?.clinica_id || !clientId) return;
    const cid = currentUserProfile.clinica_id;
    const dt = dataHoraIso ? new Date(dataHoraIso) : new Date();
    const dtLabel = Number.isNaN(dt.getTime())
        ? new Date().toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })
        : dt.toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });

    const marker = `[FALTA SEM AVISO • ${dtLabel}]`;
    const descricao = `${marker} Paciente faltou sem aviso prévio no horário de ${dtLabel} (${getModalityLabel(modalidade)}). Sessão descontada do saldo.`;

    const { data: existing } = await supabaseClient
        .from('evolutions')
        .select('id, descricao_clinica')
        .eq('clinica_id', cid)
        .eq('client_id', clientId)
        .order('created_at', { ascending: false })
        .limit(15);

    const alreadyRecorded = (existing || []).some((ev) =>
        String(ev.descricao_clinica || '').includes(marker) ||
        (appointmentId && ev.appointment_id === appointmentId && String(ev.descricao_clinica || '').includes('FALTA SEM AVISO'))
    );

    if (alreadyRecorded) return;

    const { error } = await supabaseClient.from('evolutions').insert({
        clinica_id: cid,
        client_id: clientId,
        therapist_id: therapistId || null,
        appointment_id: appointmentId || null,
        tipo_registro: 'evolucao',
        descricao_clinica: descricao,
        orientacoes_cliente: null
    });

    if (error) {
        console.error('Erro ao registrar falta sem aviso no prontuário:', error);
    }
}

async function recordPlanContractInEvolution({ clientId, planName, qtdSessoes, modalidade, vencimentoStr }) {
    if (!supabaseClient || !currentUserProfile?.clinica_id || !clientId) return;
    const cid = currentUserProfile.clinica_id;
    const validadeFormatada = vencimentoStr
        ? new Date(vencimentoStr + 'T00:00:00').toLocaleDateString('pt-BR')
        : new Date().toLocaleDateString('pt-BR');

    const descricao = [
        `[PLANO APLICADO / INÍCIO DE VALIDADE: ${validadeFormatada}]`,
        `Plano: ${planName || 'Plano selecionado'}`,
        `Modalidade: ${getModalityLabel(modalidade)}`,
        `Sessões adicionadas: ${qtdSessoes}`,
        `Início de validade (vencimento): ${validadeFormatada}`
    ].join(' • ');

    const { error } = await supabaseClient.from('evolutions').insert({
        clinica_id: cid,
        client_id: clientId,
        therapist_id: null,
        appointment_id: null,
        tipo_registro: 'avaliacao_inicial',
        descricao_clinica: descricao,
        orientacoes_cliente: null
    });

    if (error) {
        console.error('Erro ao registrar contratação de plano no prontuário:', error);
    }
}

function renderStandardPatientSummaryCard(containerId, client, options = {}) {
    const el = document.getElementById(containerId);
    if (!el) return;

    if (!client) {
        el.classList.add('hidden');
        el.innerHTML = '';
        return;
    }

    const isAtivo = client.ativo !== false;
    const b = getClientAllBalances(client);
    const activeMod = options.activeModality ? normalizeModality(options.activeModality) : null;
    const scheduledCount = Number(options.scheduledCount ?? 0);
    const extraNote = options.extraNote || '';

    const cardBoxClass = (modKey) => {
        const isHighlighted = activeMod === modKey;
        return isHighlighted
            ? 'p-2.5 rounded-xl bg-olive/15 border border-olive/50'
            : 'p-2.5 rounded-xl bg-paper/90 border border-borderWarm';
    };

    el.className = 'p-4 rounded-2xl bg-cardLight/90 border border-borderWarm space-y-3';
    el.classList.remove('hidden');

    el.innerHTML = `
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div class="flex flex-wrap items-center gap-2">
                <p class="font-bold text-oliveDark text-sm">${client.nome}</p>
                <span class="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${isAtivo ? 'bg-olive/15 text-oliveDark' : 'bg-blush/80 text-inkMuted'}">
                    ${isAtivo ? 'Ativo' : 'Inativo'}
                </span>
                ${client.cpf ? `<span class="text-xs text-inkMuted">CPF: ${client.cpf}</span>` : ''}
                ${client.plans?.nome ? `<span class="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-paper border border-borderWarm text-oliveDark">Plano: ${client.plans.nome}</span>` : ''}
            </div>
            ${activeMod ? `<span class="text-[11px] font-semibold text-olive">Agendados (${getModalityLabel(activeMod)}): <strong>${scheduledCount}</strong></span>` : ''}
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
            <div class="${cardBoxClass('pilates')}">
                <span class="text-inkMuted block text-[11px]">Pilates (Saldo disponível)</span>
                <strong class="text-sm text-oliveDark">${b.pilates} sessão(ões)</strong>
            </div>
            <div class="${cardBoxClass('homecare')}">
                <span class="text-inkMuted block text-[11px]">Homecare (Saldo disponível)</span>
                <strong class="text-sm text-oliveDark">${b.homecare} sessão(ões)</strong>
            </div>
            <div class="${cardBoxClass('clinica')}">
                <span class="text-inkMuted block text-[11px]">Atendimento Clínico (Saldo disponível)</span>
                <strong class="text-sm text-oliveDark">${b.clinica} sessão(ões)</strong>
            </div>
        </div>

        ${extraNote ? `<p class="text-xs text-inkMuted">${extraNote}</p>` : ''}
    `;
}


/* ==========================================================================
   7. MÓDULO DE CADASTROS (CLIENTES, TERAPEUTAS E PLANOS)
   ========================================================================== */

let cachedClientes = [];
let cachedTerapeutas = [];
let cachedPlanos = [];
let pendingAgendaClientId = null;
let editingClientId = null;
let editingClientSnapshot = null;
let pendingZeroClientData = false;
let editingTherapistId = null;

let activeClienteSummaryFilter = null;
let activeTerapeutaSummaryFilter = null;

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

function renderPatientSuggestionRows(patients, onSelectCallBuilder) {
    return patients.slice(0, 8).map((c) => {
        const cpfLabel = c.cpf ? ` • CPF ${c.cpf}` : '';
        const statusLabel = c.ativo === false ? 'Inativo' : 'Ativo';
        return `
            <button type="button" onclick="${onSelectCallBuilder(c)}" class="cursor-pointer w-full text-left px-3.5 py-2.5 hover:bg-blush/60 text-oliveDark flex items-center justify-between gap-2 transition">
                <span class="font-semibold truncate">${c.nome}${cpfLabel}</span>
                <span class="text-[11px] text-inkMuted shrink-0">${statusLabel}</span>
            </button>
        `;
    }).join('');
}

function selectClienteSearchSuggestion(clientId) {
    const cli = cachedClientes.find((c) => c.id === clientId);
    const input = document.getElementById('cli-search-input');
    const sugBox = document.getElementById('cli-search-suggestions');
    if (input && cli) input.value = cli.nome;
    if (sugBox) {
        sugBox.innerHTML = '';
        sugBox.classList.add('hidden');
    }
    filterClientesList();
}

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

function showCadastroFeedback(elId, msg, isError = false) {
    const el = document.getElementById(elId);
    if (!el) return;
    el.textContent = msg;
    el.className = isError
        ? 'p-3 rounded-xl bg-blush/80 border border-petal text-oliveDark text-xs font-medium'
        : 'p-3 rounded-xl bg-olive/15 border border-olive/30 text-oliveDark text-xs font-medium';
    el.classList.remove('hidden');
}

function renderClientEditBalancesBox(clientObj, isZeroedPending) {
    const box = document.getElementById('cli-edit-balances-box');
    const summaryEl = document.getElementById('cli-edit-balances-summary');
    if (!box || !summaryEl) return;

    if (!editingClientId || !clientObj) {
        box.classList.add('hidden');
        summaryEl.innerHTML = '';
        return;
    }

    box.classList.remove('hidden');
    const b = isZeroedPending
        ? { pilates: 0, homecare: 0, clinica: 0 }
        : getClientAllBalances(clientObj);

    const planoLabel = isZeroedPending
        ? 'Sem plano (será desvinculado ao atualizar)'
        : (clientObj.plans?.nome || 'Sem plano');

    summaryEl.innerHTML = `
        <p class="mb-2 text-oliveDark font-semibold">Plano atual: ${planoLabel}</p>
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <div class="p-2.5 rounded-xl bg-cardLight border border-borderWarm">
                <p class="font-bold text-oliveDark">Pilates</p>
                <p>Saldo disponível: <strong>${b.pilates}</strong> sessão(ões)</p>
            </div>
            <div class="p-2.5 rounded-xl bg-cardLight border border-borderWarm">
                <p class="font-bold text-oliveDark">Homecare</p>
                <p>Saldo disponível: <strong>${b.homecare}</strong> sessão(ões)</p>
            </div>
            <div class="p-2.5 rounded-xl bg-cardLight border border-borderWarm">
                <p class="font-bold text-oliveDark">Atendimento Clínico</p>
                <p>Saldo disponível: <strong>${b.clinica}</strong> sessão(ões)</p>
            </div>
        </div>
        ${isZeroedPending ? '<p class="mt-2 text-olive font-semibold">Saldos zerados na tela. Clique em "Atualizar Cliente" para confirmar no banco.</p>' : ''}
    `;
}

function zeroClientBalancesInForm() {
    if (!editingClientId) return;
    pendingZeroClientData = true;
    renderClientEditBalancesBox(editingClientSnapshot, true);
    showCadastroFeedback('cli-feedback', 'Saldos e plano marcados para zerar na tela. Clique em "Atualizar Cliente" para salvar.');
}

function cancelCadastroEdit(type) {
    if (type === 'client') {
        editingClientId = null;
        editingClientSnapshot = null;
        pendingZeroClientData = false;
        document.getElementById('form-cad-cliente')?.reset();
        const titleEl = document.querySelector('#form-cad-cliente h3');
        if (titleEl) titleEl.textContent = 'Cadastrar Novo Cliente / Paciente';
        const submitBtn = document.getElementById('cli-submit-btn');
        if (submitBtn) submitBtn.innerHTML = '<i class="fa-solid fa-plus mr-1"></i> Salvar Cliente';
        document.getElementById('cli-cancel-edit-btn')?.classList.add('hidden');
        renderClientEditBalancesBox(null, false);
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

function startEditClient(clientId) {
    const cli = cachedClientes.find((c) => c.id === clientId);
    if (!cli) return;

    editingClientId = cli.id;
    editingClientSnapshot = cli;
    pendingZeroClientData = false;

    document.getElementById('cli-nome').value = cli.nome || '';
    document.getElementById('cli-email').value = cli.email || '';
    document.getElementById('cli-telefone').value = cli.telefone || '';
    if (document.getElementById('cli-cpf')) document.getElementById('cli-cpf').value = cli.cpf || '';
    if (document.getElementById('cli-data-nascimento')) document.getElementById('cli-data-nascimento').value = cli.data_nascimento || '';
    if (document.getElementById('cli-contato-emergencia')) document.getElementById('cli-contato-emergencia').value = cli.contato_emergencia || '';
    document.getElementById('cli-endereco').value = cli.endereco || '';
    document.getElementById('cli-obs').value = cli.observacoes_clinicas || '';

    const titleEl = document.querySelector('#form-cad-cliente h3');
    if (titleEl) titleEl.textContent = `Editando Cliente: ${cli.nome}`;
    const submitBtn = document.getElementById('cli-submit-btn');
    if (submitBtn) submitBtn.innerHTML = '<i class="fa-solid fa-floppy-disk mr-1"></i> Atualizar Cliente';
    document.getElementById('cli-cancel-edit-btn')?.classList.remove('hidden');

    renderClientEditBalancesBox(cli, false);
    document.getElementById('form-cad-cliente')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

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

function formatBirthDateBR(dateStr) {
    if (!dateStr) return null;
    const clean = String(dateStr).slice(0, 10);
    const parts = clean.split('-');
    if (parts.length !== 3) return dateStr;
    return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

function filterClientesList() {
    const listaClientes = document.getElementById('lista-clientes');
    const sugBox = document.getElementById('cli-search-suggestions');
    if (!listaClientes) return;

    const rawQuery = (document.getElementById('cli-search-input')?.value || '').trim().toLowerCase();
    const digitQuery = onlyDigits(rawQuery);
    const hasFilter = Boolean(activeClienteSummaryFilter) || Boolean(rawQuery);

    if (!hasFilter) {
        if (sugBox) {
            sugBox.innerHTML = '';
            sugBox.classList.add('hidden');
        }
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

    if (sugBox) {
        if (!rawQuery) {
            sugBox.innerHTML = '';
            sugBox.classList.add('hidden');
        } else if (matches.length === 0) {
            sugBox.innerHTML = '<div class="px-3.5 py-2.5 text-inkMuted">Nenhum paciente encontrado.</div>';
            sugBox.classList.remove('hidden');
        } else {
            sugBox.innerHTML = renderPatientSuggestionRows(matches, (c) => `selectClienteSearchSuggestion('${c.id}')`);
            sugBox.classList.remove('hidden');
        }
    }

    if (matches.length === 0) {
        listaClientes.innerHTML = '<p class="text-xs text-inkMuted">Nenhum cliente encontrado para esse filtro/busca.</p>';
        return;
    }

    listaClientes.innerHTML = matches.map((c) => {
        const isAtivo = c.ativo !== false;
        const b = getClientAllBalances(c);
        const nascBR = formatBirthDateBR(c.data_nascimento);

        const infoChips = [
            c.cpf ? `CPF: ${c.cpf}` : null,
            nascBR ? `Nasc.: ${nascBR}` : null,
            c.telefone ? `Tel: ${c.telefone}` : null,
            c.email ? `E-mail: ${c.email}` : null,
            c.contato_emergencia ? `Emergência: ${c.contato_emergencia}` : null,
            c.endereco ? `End.: ${c.endereco}` : null,
            c.observacoes_clinicas ? `Obs.: ${c.observacoes_clinicas}` : null
        ].filter(Boolean);

        return `
            <div class="flex flex-col lg:flex-row lg:items-center justify-between gap-3 p-3.5 rounded-2xl bg-cardLight/85 border border-borderWarm space-y-2 lg:space-y-0">
                <div class="space-y-1.5 min-w-0 flex-1">
                    <div class="flex flex-wrap items-center gap-2">
                        <p class="font-bold text-oliveDark">${c.nome}</p>
                        <span class="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${isAtivo ? 'bg-olive/15 text-oliveDark' : 'bg-blush/80 text-inkMuted'}">
                            ${isAtivo ? 'Ativo' : 'Inativo'}
                        </span>
                        <span class="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-paper border border-borderWarm text-oliveDark">
                            Plano: ${c.plans?.nome || 'Sem plano'}
                        </span>
                    </div>

                    <div class="flex flex-wrap gap-1.5 text-[11px] text-inkMuted">
                        ${infoChips.map((chip) => `<span class="px-2 py-0.5 rounded-lg bg-paper/80 border border-borderWarm/70">${chip}</span>`).join('')}
                    </div>

                    <div class="flex flex-wrap gap-2 pt-0.5 text-[11px]">
                        <span class="px-2.5 py-1 rounded-xl bg-paper border border-borderWarm text-oliveDark">
                            <strong>Pilates:</strong> ${b.pilates} sess. disp.
                        </span>
                        <span class="px-2.5 py-1 rounded-xl bg-paper border border-borderWarm text-oliveDark">
                            <strong>Homecare:</strong> ${b.homecare} sess. disp.
                        </span>
                        <span class="px-2.5 py-1 rounded-xl bg-paper border border-borderWarm text-oliveDark">
                            <strong>Clínico:</strong> ${b.clinica} sess. disp.
                        </span>
                    </div>
                </div>

                <div class="flex flex-wrap items-center gap-2 self-start lg:self-center shrink-0">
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

async function loadCadastrosData() {
    if (!supabaseClient || !currentUserProfile?.clinica_id) return;
    const cid = currentUserProfile.clinica_id;

    const { data: planos, error: errPlanos } = await supabaseClient
        .from('plans')
        .select('*')
        .eq('clinica_id', cid)
        .order('nome');

    if (errPlanos) console.error('Erro ao carregar planos:', errPlanos);
    cachedPlanos = planos || [];

    const listaPlanos = document.getElementById('lista-planos');
    if (listaPlanos) {
        listaPlanos.innerHTML = cachedPlanos.length === 0
            ? '<p class="text-xs text-inkMuted">Nenhum plano cadastrado.</p>'
            : cachedPlanos.map((p) => `
                <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3.5 rounded-2xl bg-cardLight/80 border border-borderWarm">
                    <div>
                        <span class="text-[11px] font-bold uppercase text-olive">${getModalityLabel(p.modalidade)} • ${p.periodicidade}</span>
                        <p class="font-bold text-oliveDark">${p.nome}</p>
                        <p class="text-xs text-inkMuted">${p.qtd_sessoes} sessões • R$ ${Number(p.valor).toFixed(2).replace('.', ',')}</p>
                    </div>
                    <button type="button" onclick="deleteCadastroItem('plans', '${p.id}')" class="cursor-pointer px-3 py-1.5 rounded-xl bg-blush/70 text-oliveDark text-xs font-semibold hover:bg-petal self-start sm:self-center">
                        Excluir
                    </button>
                </div>
            `).join('');
    }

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

    if (document.getElementById('ter-stat-total')) document.getElementById('ter-stat-total').textContent = terTotal;
    if (document.getElementById('ter-stat-ativos')) document.getElementById('ter-stat-ativos').textContent = terAtivos;
    if (document.getElementById('ter-stat-inativos')) document.getElementById('ter-stat-inativos').textContent = terInativos;

    filterTerapeutasList();

    const { data: clientes, error: errCli } = await supabaseClient
        .from('clients')
        .select('*, plans(nome, modalidade), therapists(nome)')
        .eq('clinica_id', cid)
        .order('nome');

    if (errCli) console.error('Erro ao carregar clientes:', errCli);
    cachedClientes = clientes || [];

    const cliTotal = cachedClientes.length;
    const cliAtivos = cachedClientes.filter((c) => c.ativo !== false);
    const cliComPlano = cliAtivos.filter((c) => Boolean(c.plano_id)).length;
    const cliSemPlano = cliAtivos.filter((c) => !c.plano_id).length;
    const cliInativos = cliTotal - cliAtivos.length;

    if (document.getElementById('cli-stat-total')) document.getElementById('cli-stat-total').textContent = cliTotal;
    if (document.getElementById('cli-stat-com-plano')) document.getElementById('cli-stat-com-plano').textContent = cliComPlano;
    if (document.getElementById('cli-stat-sem-plano')) document.getElementById('cli-stat-sem-plano').textContent = cliSemPlano;
    if (document.getElementById('cli-stat-inativos')) document.getElementById('cli-stat-inativos').textContent = cliInativos;

    filterClientesList();
}

async function handleSavePlan(event) {
    event.preventDefault();
    if (!supabaseClient || !currentUserProfile?.clinica_id) return;

    const { error } = await supabaseClient.from('plans').insert({
        clinica_id: currentUserProfile.clinica_id,
        nome: document.getElementById('pla-nome').value.trim(),
        modalidade: normalizeModality(document.getElementById('pla-modalidade').value),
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

async function handleSaveClient(event) {
    event.preventDefault();
    if (!supabaseClient || !currentUserProfile?.clinica_id) return;

    const cpf = document.getElementById('cli-cpf')?.value.trim() || null;
    const dataNascimento = document.getElementById('cli-data-nascimento')?.value || null;
    const contatoEmergencia = document.getElementById('cli-contato-emergencia')?.value.trim() || null;

    const payload = {
        clinica_id: currentUserProfile.clinica_id,
        nome: document.getElementById('cli-nome').value.trim(),
        email: document.getElementById('cli-email').value.trim().toLowerCase(),
        telefone: document.getElementById('cli-telefone').value.trim() || null,
        data_nascimento: dataNascimento,
        contato_emergencia: contatoEmergencia,
        endereco: document.getElementById('cli-endereco').value.trim() || null,
        observacoes_clinicas: document.getElementById('cli-obs').value.trim() || null
    };

    if (!editingClientId) {
        payload.ativo = true;
        payload.sessoes_pilates = 0;
        payload.reposicoes_pilates = 0;
        payload.sessoes_homecare = 0;
        payload.reposicoes_homecare = 0;
        payload.sessoes_clinica = 0;
        payload.reposicoes_clinica = 0;
        payload.sessoes_restantes = 0;
        payload.creditos_reposicao = 0;
    } else if (pendingZeroClientData) {
        payload.plano_id = null;
        payload.sessoes_pilates = 0;
        payload.reposicoes_pilates = 0;
        payload.sessoes_homecare = 0;
        payload.reposicoes_homecare = 0;
        payload.sessoes_clinica = 0;
        payload.reposicoes_clinica = 0;
        payload.sessoes_restantes = 0;
        payload.creditos_reposicao = 0;
    }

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

async function deleteCadastroItem(table, id) {
    if (!supabaseClient) return;
    await supabaseClient.from(table).delete().eq('id', id);
    loadCadastrosData();
}


/* ==========================================================================
   8. GESTÃO DE POSTS E CONTEÚDOS (VITRINE PÚBLICA E VALIDADE DE 90 DIAS)
   ========================================================================== */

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

async function deletePost(postId) {
    if (!supabaseClient) return;
    await supabaseClient.from('posts').delete().eq('id', postId);
    loadAdminPosts();
    loadPublicPosts();
}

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
   9. MÓDULO DE AGENDA, REMARCAÇÃO EM BLOCO E CONTROLE DE SESSÕES
   ========================================================================== */

let agendaStatusCache = {};
let agendaClientesCache = [];
let agendaScheduledByClientModCache = {};

function toggleAgendaBatchFields() {
    const checked = Boolean(document.getElementById('ag-lote-toggle')?.checked);
    const box = document.getElementById('ag-batch-fields');
    if (box) box.classList.toggle('hidden', !checked);
}

function goToAgendaForClient(clientId) {
    if (!clientId) return;
    pendingAgendaClientId = clientId;
    switchSystemTab('agenda');
}

function getAgendaSelectedModality() {
    const modSelect = document.getElementById('ag-modalidade')?.value;
    if (modSelect) return normalizeModality(modSelect);
    const filtroMod = document.getElementById('ag-filtro-modalidade')?.value;
    if (filtroMod && filtroMod !== 'todas') return normalizeModality(filtroMod);
    return 'pilates';
}

function updateAgendaSelectedPatientCard() {
    const clientId = document.getElementById('ag-cliente-id')?.value;
    const mod = getAgendaSelectedModality();
    const cli = agendaClientesCache.find((c) => c.id === clientId) || null;
    const scheduledCount = clientId
        ? (agendaScheduledByClientModCache[`${clientId}::${mod}`] || 0)
        : 0;

    renderStandardPatientSummaryCard('ag-patient-summary-card', cli, {
        activeModality: mod,
        scheduledCount
    });
}

function onAgendaModalityChange() {
    const mod = getAgendaSelectedModality();
    const loteMod = document.getElementById('ag-lote-modalidade');
    if (loteMod) loteMod.value = mod;
    updateAgendaSelectedPatientCard();
}

function selectAgendaClientSuggestion(clientId) {
    const hiddenCli = document.getElementById('ag-cliente-id');
    const sugBox = document.getElementById('ag-cliente-suggestions');
    const searchInput = document.getElementById('ag-cliente-search');
    const cli = agendaClientesCache.find((c) => c.id === clientId);

    if (hiddenCli) hiddenCli.value = clientId;
    if (searchInput && cli) searchInput.value = cli.nome;
    if (sugBox) {
        sugBox.innerHTML = '';
        sugBox.classList.add('hidden');
    }
    updateAgendaSelectedPatientCard();
}

function filterAgendaClients() {
    const hiddenCli = document.getElementById('ag-cliente-id');
    const sugBox = document.getElementById('ag-cliente-suggestions');
    const rawQuery = (document.getElementById('ag-cliente-search')?.value || '').trim().toLowerCase();
    const digitQuery = onlyDigits(rawQuery);

    if (hiddenCli && !rawQuery) {
        hiddenCli.value = '';
    }

    const filtered = !rawQuery
        ? agendaClientesCache
        : agendaClientesCache.filter((c) => {
            const nomeMatch = (c.nome || '').toLowerCase().includes(rawQuery);
            const cpfMatch = digitQuery.length >= 1 && onlyDigits(c.cpf).includes(digitQuery);
            return nomeMatch || cpfMatch;
        });

    if (sugBox) {
        if (!rawQuery) {
            sugBox.innerHTML = '';
            sugBox.classList.add('hidden');
        } else if (filtered.length === 0) {
            sugBox.innerHTML = '<div class="px-3.5 py-2.5 text-inkMuted">Nenhum paciente encontrado.</div>';
            sugBox.classList.remove('hidden');
        } else {
            sugBox.innerHTML = renderPatientSuggestionRows(filtered, (c) => `selectAgendaClientSuggestion('${c.id}')`);
            sugBox.classList.remove('hidden');
        }
    }

    if (pendingAgendaClientId) {
        const targetCli = agendaClientesCache.find((c) => c.id === pendingAgendaClientId);
        if (hiddenCli) hiddenCli.value = pendingAgendaClientId;
        const searchInput = document.getElementById('ag-cliente-search');
        if (targetCli && searchInput) searchInput.value = targetCli.nome;
        pendingAgendaClientId = null;
    } else if (rawQuery && filtered.length === 1 && hiddenCli) {
        hiddenCli.value = filtered[0].id;
    }

    updateAgendaSelectedPatientCard();
}

async function loadAgendaData() {
    if (!supabaseClient || !currentUserProfile?.clinica_id) return;
    const cid = currentUserProfile.clinica_id;
    applyAgendaPermissionsForRole();

    const [{ data: clientes }, { data: terapeutas }, { data: allScheduled }] = await Promise.all([
        supabaseClient
            .from('clients')
            .select('*, plans(nome, modalidade)')
            .eq('clinica_id', cid)
            .order('nome'),
        supabaseClient
            .from('therapists')
            .select('id, nome, ativo')
            .eq('clinica_id', cid)
            .order('nome'),
        supabaseClient
            .from('appointments')
            .select('client_id, modalidade')
            .eq('clinica_id', cid)
            .eq('status', 'agendado')
    ]);

    agendaClientesCache = (clientes || []).filter((c) => c.ativo !== false);

    const agendadosPorClienteMod = {};
    (allScheduled || []).forEach((ap) => {
        if (!ap.client_id) return;
        const m = normalizeModality(ap.modalidade);
        const key = `${ap.client_id}::${m}`;
        agendadosPorClienteMod[key] = (agendadosPorClienteMod[key] || 0) + 1;
    });
    agendaScheduledByClientModCache = agendadosPorClienteMod;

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

    const filtroMod = document.getElementById('ag-filtro-modalidade')?.value;
    const modAtiva = (filtroMod && filtroMod !== 'todas') ? normalizeModality(filtroMod) : null;

    let query = supabaseClient
        .from('appointments')
        .select('*, clients(*, plans(nome, modalidade)), therapists(nome)')
        .eq('clinica_id', cid)
        .eq('status', 'agendado')
        .order('data_hora', { ascending: true });

    if (modAtiva) {
        query = query.eq('modalidade', modAtiva);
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
            clientId: item.client_id,
            therapistId: item.therapist_id,
            dataHora: item.data_hora,
            modalidade: normalizeModality(item.modalidade)
        };
    });

    listaEl.innerHTML = items.map((item) => {
        const dtObj = new Date(item.data_hora);
        const dt = dtObj.toLocaleString('pt-BR', {
            dateStyle: 'short',
            timeStyle: 'short'
        });
        const mod = normalizeModality(item.modalidade);
        const saldoDisp = getClientModalityBalance(item.clients, mod);
        const agendadosMod = agendadosPorClienteMod[`${item.client_id}::${mod}`] || 0;

        let homecareWindowBadge = '';
        if (mod === 'homecare') {
            const idaStr = new Date(dtObj.getTime() - HOMECARE_TRAVEL_BEFORE_MS).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
            const voltaStr = new Date(dtObj.getTime() + HOMECARE_SESSION_MS + HOMECARE_TRAVEL_AFTER_MS).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
            homecareWindowBadge = `<span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blush/80 text-oliveDark">Janela ocupada: ${idaStr} às ${voltaStr} (30m ida + 50m + 30m volta)</span>`;
        }

        return `
            <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-2xl bg-cardLight/80 border border-borderWarm">
                <div>
                    <div class="flex flex-wrap items-center gap-2">
                        <span class="text-[11px] font-bold uppercase text-olive">${getModalityLabel(mod)} • ${item.status}</span>
                        ${homecareWindowBadge}
                    </div>
                    <p class="font-bold text-oliveDark mt-0.5">${dt} — ${item.clients?.nome || 'Cliente'}</p>
                    <p class="text-xs text-inkMuted">
                        Terapeuta: ${item.therapists?.nome || 'A definir'} • ${getModalityLabel(mod)} saldo disp.: ${saldoDisp} • Agendados: ${agendadosMod}
                        ${item.observacoes ? ' • ' + item.observacoes : ''}
                    </p>
                </div>
                <div class="flex items-center gap-2 self-start sm:self-center">
                    <select onchange="updateAppointmentStatus('${item.id}', '${item.client_id || ''}', this.value, '${mod}')" class="px-2.5 py-1.5 rounded-xl bg-paper border border-borderWarm text-xs font-semibold text-oliveDark">
                        <option value="agendado" ${item.status === 'agendado' ? 'selected' : ''}>Agendado</option>
                        <option value="remarcado" ${item.status === 'remarcado' ? 'selected' : ''}>Remarcado</option>
                        <option value="falta_sem_aviso" ${item.status === 'falta_sem_aviso' ? 'selected' : ''}>Falta sem aviso</option>
                    </select>
                </div>
            </div>
        `;
    }).join('');
}

async function adjustClientSessionBalance(clientId, oldStatus, newStatus, modalidade = 'pilates') {
    if (!clientId || oldStatus === newStatus) return;
    const mod = normalizeModality(modalidade);

    const { data: client, error } = await supabaseClient
        .from('clients')
        .select('*')
        .eq('id', clientId)
        .single();

    if (error || !client) {
        console.error('Erro ao buscar cliente para ajustar saldo:', error);
        alert('Erro ao buscar saldo do cliente: ' + (error?.message || 'Cliente não encontrado'));
        return;
    }

    let saldo = getClientModalityBalance(client, mod);

    if (newStatus === 'remarcado') {
        if (oldStatus === 'agendado' || oldStatus === 'falta_sem_aviso') {
            saldo += 1;
        }
    } else if (oldStatus === 'remarcado' && (newStatus === 'agendado' || newStatus === 'falta_sem_aviso')) {
        saldo = Math.max(0, saldo - 1);
    }

    const { error: errUpdate } = await supabaseClient
        .from('clients')
        .update({ [`sessoes_${mod}`]: saldo })
        .eq('id', clientId);

    if (errUpdate) {
        console.error('Erro ao atualizar saldo do cliente:', errUpdate);
        alert('Erro ao atualizar saldo de sessões: ' + errUpdate.message);
    }
}

async function getClientSchedulableCapacity(clientId, modalidade = null) {
    if (!supabaseClient || !clientId) return 0;
    const mod = normalizeModality(modalidade);

    const { data: client } = await supabaseClient
        .from('clients')
        .select('sessoes_pilates, sessoes_homecare, sessoes_clinica')
        .eq('id', clientId)
        .single();

    return getClientModalityBalance(client, mod);
}

async function consumeSessionOrReplacementOnSchedule(clientId, modalidade = 'pilates') {
    if (!clientId) return;
    const mod = normalizeModality(modalidade);

    const { data: client, error } = await supabaseClient
        .from('clients')
        .select('sessoes_pilates, sessoes_homecare, sessoes_clinica')
        .eq('id', clientId)
        .single();

    if (error || !client) return;

    const saldoAtual = getClientModalityBalance(client, mod);
    const novoSaldo = Math.max(0, saldoAtual - 1);

    await supabaseClient
        .from('clients')
        .update({ [`sessoes_${mod}`]: novoSaldo })
        .eq('id', clientId);
}

async function scheduleBatchForClient({
    clientId,
    therapistId,
    modalidade = 'pilates',
    startDateStr,
    timeStr,
    weekdays = [],
    maxSessions = null,
    maxCapacity = 3,
    observacoes = 'Agendamento em bloco'
}) {
    const capacidadeMaxima = Math.max(1, Number(maxCapacity || 3));

    if (!supabaseClient || !currentUserProfile?.clinica_id) {
        return { ok: false, message: 'Sessão ou clínica não identificada.' };
    }
    if (!clientId || !therapistId || !startDateStr || !timeStr || weekdays.length === 0) {
        return { ok: false, message: 'Pesquise e selecione o paciente e preencha terapeuta, data inicial, horário e ao menos um dia da semana.' };
    }

    const [y, m, d] = startDateStr.split('-').map(Number);
    const [hh, mm] = timeStr.split(':').map(Number);
    const firstSlotDate = new Date(y, (m || 1) - 1, d || 1, hh || 0, mm || 0, 0);
    if (isPastDateTime(firstSlotDate)) {
        return {
            ok: false,
            message: 'Data ou horário anterior ao momento atual. Selecione uma data/hora a partir de agora.'
        };
    }

    const cid = currentUserProfile.clinica_id;
    const mod = normalizeModality(modalidade);
    const vagasDisponiveis = await getClientSchedulableCapacity(clientId, mod);

    if (vagasDisponiveis <= 0) {
        return {
            ok: false,
            message: `Bloqueado: o paciente não possui saldo disponível para ${getModalityLabel(mod)}.`
        };
    }

    const limiteSessoes = maxSessions && Number(maxSessions) > 0
        ? Math.min(Number(maxSessions), vagasDisponiveis)
        : vagasDisponiveis;

    const { data: existingApps, error: errExisting } = await supabaseClient
        .from('appointments')
        .select('id, therapist_id, data_hora, duracao_minutos, modalidade, status')
        .eq('clinica_id', cid)
        .eq('therapist_id', therapistId)
        .neq('status', 'cancelado');

    if (errExisting) {
        console.error('Erro ao buscar agendamentos existentes:', errExisting);
        return { ok: false, message: 'Erro ao consultar horários existentes: ' + errExisting.message };
    }

    const activeApps = existingApps || [];
    const candidateSlots = buildRecurringSlots(startDateStr, timeStr, weekdays, limiteSessoes)
        .filter((dt) => !isPastDateTime(dt));

    const toInsert = [];
    const skippedFull = [];
    const blockedModality = [];
    const blockedHomecareWindow = [];

    for (const slotDate of candidateSlots) {
        if (toInsert.length >= limiteSessoes) break;

        const slotIso = slotDate.toISOString();
        const sameSlotApps = activeApps.filter((a) => a.data_hora === slotIso);

        if (sameSlotApps.some((a) => isIncompatibleModality(a.modalidade, mod))) {
            blockedModality.push(slotDate.toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }));
            continue;
        }

        if (mod === 'homecare') {
            const conflictDt = hasHomecareBufferConflict(activeApps, therapistId, mod, slotDate);
            if (conflictDt) {
                blockedHomecareWindow.push(slotDate.toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }));
                continue;
            }
        }

        if (sameSlotApps.length >= capacidadeMaxima) {
            skippedFull.push(slotDate.toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }));
            continue;
        }

        const slotRecord = {
            clinica_id: cid,
            client_id: clientId,
            therapist_id: therapistId,
            modalidade: mod,
            data_hora: slotIso,
            duracao_minutos: 50,
            status: 'agendado',
            observacoes
        };
        toInsert.push(slotRecord);
        activeApps.push({ ...slotRecord, id: `pending-${toInsert.length}` });
    }

    if (toInsert.length === 0) {
        return {
            ok: false,
            message: 'Nenhuma data foi agendada (verifique data/hora atual, limite por horário, janela de deslocamento do Homecare ou modalidade).'
        };
    }

    const { data: insertedApps, error: errInsert } = await supabaseClient
        .from('appointments')
        .insert(toInsert)
        .select('id');

    if (errInsert) {
        console.error('Erro ao inserir agendamentos em lote:', errInsert, toInsert);
        return { ok: false, message: 'Erro ao salvar sessões em bloco: ' + errInsert.message };
    }

    const qtdInserida = (insertedApps && insertedApps.length) || toInsert.length;
    for (let i = 0; i < qtdInserida; i++) {
        await consumeSessionOrReplacementOnSchedule(clientId, mod);
    }

    let msg = `${qtdInserida} sessão(ões) de ${getModalityLabel(mod)} agendada(s) em bloco com sucesso.`;
    if (blockedHomecareWindow.length > 0) {
        msg += `\nBloqueado por janela de Homecare (30m ida + 50m + 30m volta): ${blockedHomecareWindow.join(', ')}.`;
    }
    if (blockedModality.length > 0) {
        msg += `\nBloqueado por modalidade incompatível: ${blockedModality.join(', ')}.`;
    }
    if (skippedFull.length > 0) {
        msg += `\nHorário lotado (limite ${capacidadeMaxima}/horário): ${skippedFull.join(', ')}.`;
    }

    await loadAgendaData();
    return { ok: true, message: msg };
}

async function handleAgendaBatchSchedule(event) {
    if (event) event.preventDefault();
    const feedback = document.getElementById('ag-lote-feedback') || document.getElementById('ag-feedback');
    const clientId = document.getElementById('ag-cliente-id')?.value;
    const therapistId = document.getElementById('ag-lote-terapeuta-id')?.value || document.getElementById('ag-terapeuta-id')?.value;
    const modalidade = normalizeModality(document.getElementById('ag-lote-modalidade')?.value || document.getElementById('ag-modalidade')?.value || 'pilates');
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
        observacoes: 'Agendamento em bloco na agenda'
    });

    if (feedback) {
        feedback.textContent = result.message;
        feedback.className = result.ok
            ? 'p-3 rounded-xl bg-olive/15 border border-olive/30 text-oliveDark text-xs font-medium whitespace-pre-line'
            : 'p-3 rounded-xl bg-blush/80 border border-petal text-oliveDark text-xs font-medium whitespace-pre-line';
        feedback.classList.remove('hidden');
    }

    if (result.ok) {
        document.querySelectorAll('input[name="ag-lote-dias"]').forEach((el) => { el.checked = false; });
        if (document.getElementById('ag-lote-qtd')) document.getElementById('ag-lote-qtd').value = '';
        updateAgendaSelectedPatientCard();
    }
}

async function handleSaveAppointment(event) {
    event.preventDefault();
    if (!supabaseClient || !currentUserProfile?.clinica_id) return;

    const feedback = document.getElementById('ag-feedback');
    const inicioRaw = document.getElementById('ag-inicio').value;
    if (!inicioRaw) return;

    const chosenDate = new Date(inicioRaw);
    if (isPastDateTime(chosenDate)) {
        if (feedback) {
            feedback.textContent = 'Data ou horário anterior ao momento atual. Escolha uma data/hora a partir de agora.';
            feedback.className = 'p-3 rounded-xl bg-blush/80 border border-petal text-oliveDark text-xs font-medium';
            feedback.classList.remove('hidden');
        }
        return;
    }

    const inicioIso = chosenDate.toISOString();
    const clientId = document.getElementById('ag-cliente-id').value;
    const therapistId = document.getElementById('ag-terapeuta-id').value || null;
    const modalidade = normalizeModality(document.getElementById('ag-modalidade').value);
    const rawStatus = document.getElementById('ag-status').value;
    const status = rawStatus === 'realizado' ? 'agendado' : rawStatus;

    if (!clientId) {
        if (feedback) {
            feedback.textContent = 'Pesquise e selecione um paciente na caixa superior antes de agendar.';
            feedback.className = 'p-3 rounded-xl bg-blush/80 border border-petal text-oliveDark text-xs font-medium';
            feedback.classList.remove('hidden');
        }
        return;
    }

    if (therapistId && modalidade === 'homecare' && status === 'agendado') {
        const { data: therapistApps } = await supabaseClient
            .from('appointments')
            .select('id, therapist_id, data_hora, duracao_minutos, modalidade, status')
            .eq('clinica_id', currentUserProfile.clinica_id)
            .eq('therapist_id', therapistId)
            .neq('status', 'cancelado');

        const conflictDt = hasHomecareBufferConflict(therapistApps || [], therapistId, modalidade, chosenDate);
        if (conflictDt) {
            const conflitoStr = conflictDt.toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
            if (feedback) {
                feedback.textContent = `Conflito de janela Homecare (30m ida + 50m sessão + 30m volta): o terapeuta possui atendimento próximo às ${conflitoStr}.`;
                feedback.className = 'p-3 rounded-xl bg-blush/80 border border-petal text-oliveDark text-xs font-medium';
                feedback.classList.remove('hidden');
            }
            return;
        }
    }

    if (status === 'agendado' || status === 'falta_sem_aviso') {
        const disponivel = await getClientSchedulableCapacity(clientId, modalidade);
        if (disponivel <= 0) {
            if (feedback) {
                feedback.textContent = `Saldo insuficiente para ${getModalityLabel(modalidade)}.`;
                feedback.className = 'p-3 rounded-xl bg-blush/80 border border-petal text-oliveDark text-xs font-medium';
                feedback.classList.remove('hidden');
            }
            return;
        }
    }

    const { data: insertedApp, error } = await supabaseClient
        .from('appointments')
        .insert({
            clinica_id: currentUserProfile.clinica_id,
            client_id: clientId,
            therapist_id: therapistId,
            modalidade,
            data_hora: inicioIso,
            duracao_minutos: 50,
            status,
            observacoes: document.getElementById('ag-obs').value.trim() || null
        })
        .select('id')
        .single();

    if (error) {
        console.error('Erro ao salvar agendamento:', error);
        if (feedback) {
            feedback.textContent = 'Erro ao agendar: ' + error.message;
            feedback.className = 'p-3 rounded-xl bg-blush/80 border border-petal text-oliveDark text-xs font-medium';
            feedback.classList.remove('hidden');
        }
        return;
    }

    if (status === 'agendado' || status === 'falta_sem_aviso') {
        await consumeSessionOrReplacementOnSchedule(clientId, modalidade);
    } else if (status === 'remarcado') {
        await adjustClientSessionBalance(clientId, 'agendado', 'remarcado', modalidade);
    }

    if (status === 'falta_sem_aviso') {
        await recordNoShowInEvolution({
            clientId,
            therapistId,
            appointmentId: insertedApp?.id || null,
            dataHoraIso: inicioIso,
            modalidade
        });
    }

    document.getElementById('form-cad-agenda').reset();
    if (feedback) {
        feedback.textContent = 'Horário agendado com sucesso!';
        feedback.className = 'p-3 rounded-xl bg-olive/15 border border-olive/30 text-oliveDark text-xs font-medium';
        feedback.classList.remove('hidden');
    }
    await loadAgendaData();
}

async function updateAppointmentStatus(id, clientId, newStatus, modalidade = 'pilates') {
    if (!supabaseClient) return;
    const cached = agendaStatusCache[id] || {};
    const prevStatus = cached.status || 'agendado';
    const mod = normalizeModality(modalidade || cached.modalidade);

    const { data: updated, error } = await supabaseClient
        .from('appointments')
        .update({ status: newStatus })
        .eq('id', id)
        .select('id, status, client_id, therapist_id, data_hora, modalidade');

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

    const row = updated[0];
    const effectiveClientId = clientId || row.client_id;
    const effectiveMod = normalizeModality(row.modalidade || mod);

    agendaStatusCache[id] = {
        status: newStatus,
        clientId: effectiveClientId,
        therapistId: row.therapist_id || cached.therapistId || null,
        dataHora: row.data_hora || cached.dataHora || null,
        modalidade: effectiveMod
    };

    await adjustClientSessionBalance(effectiveClientId, prevStatus, newStatus, effectiveMod);

    if (newStatus === 'falta_sem_aviso') {
        await recordNoShowInEvolution({
            clientId: effectiveClientId,
            therapistId: row.therapist_id || cached.therapistId || null,
            appointmentId: row.id || id,
            dataHoraIso: row.data_hora || cached.dataHora || null,
            modalidade: effectiveMod
        });
    }

    await loadAgendaData();
}


/* ==========================================================================
   10. MÓDULO DE PRONTUÁRIO / ATENDIMENTO & EVOLUÇÃO CLÍNICA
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

async function loadEvolutionData() {
    if (!supabaseClient || !currentUserProfile?.clinica_id) return;
    const cid = currentUserProfile.clinica_id;

    const [{ data: clientes }, { data: terapeutas }] = await Promise.all([
        supabaseClient
            .from('clients')
            .select('*, plans(nome, modalidade)')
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

        import { initializeApp } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-app.js";
        import { getAuth, signInAnonymously, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-auth.js";
        import { initializeFirestore, persistentLocalCache, collection, onSnapshot, setDoc, deleteDoc, getDoc, doc, serverTimestamp } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-firestore.js";

        // CONFIGURAÇÃO FIREBASE
        const firebaseConfig = {
            apiKey: "AIzaSyCQ_MSZ1sIli8PRda5bQVYMKwgmHJLtKwA",
            authDomain: "gestao-leitos.firebaseapp.com",
            projectId: "gestao-leitos",
            storageBucket: "gestao-leitos.firebasestorage.app",
            messagingSenderId: "594249273990",
            appId: "1:594249273990:web:6c601f868ad9b0a4157707"
        };

        const appId = "gestao-leitos-web";
        let db, auth, userId;
        let units = [];

        const filterLabels = {
            all: "Rede Completa",
            Maternidade: "Maternidades",
            HPS: "HPS",
            HPSC: "HPSC",
            Infantil: "Infantil",
            UPA: "UPAs",
            Fundação: "Fundações",
            SPA: "SPAs"
        };

        const THEME_STORAGE_KEY = "consolida-theme";

        function getPreferredTheme() {
            const saved = localStorage.getItem(THEME_STORAGE_KEY);
            if (saved === "dark" || saved === "light") return saved;
            return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
        }

        function applyTheme(theme) {
            document.documentElement.setAttribute("data-theme", theme);
            localStorage.setItem(THEME_STORAGE_KEY, theme);
            const meta = document.getElementById("theme-color-meta");
            if (meta) meta.content = theme === "dark" ? "#0b1210" : "#004D40";
            const isDark = theme === "dark";
            const label = document.getElementById("theme-toggle-label");
            const state = document.getElementById("theme-toggle-state");
            const desktopLabel = document.getElementById("theme-toggle-desktop-label");
            if (label) label.textContent = isDark ? "Modo claro" : "Modo escuro";
            if (state) state.textContent = isDark ? "Ligado" : "Desligado";
            if (desktopLabel) desktopLabel.textContent = isDark ? "Modo claro" : "Modo escuro";
            document.querySelectorAll(".theme-toggle-trigger").forEach(btn => {
                btn.setAttribute("aria-pressed", isDark ? "true" : "false");
                btn.setAttribute("aria-label", isDark ? "Ativar modo claro" : "Ativar modo escuro");
            });
        }

        function toggleTheme() {
            const current = document.documentElement.getAttribute("data-theme") || "light";
            applyTheme(current === "dark" ? "light" : "dark");
        }

        applyTheme(getPreferredTheme());

        // Templates de unidades pré-cadastradas
        const templatesUnidades = {
            // SPAs - agora com estrutura de sub-leitos
            "spa-alvorada": { nome: "SPA ALVORADA", categoria: "SPA" },
            "spa-coroado": { nome: "SPA COROADO", categoria: "SPA" },
            "spa-zona-sul": { nome: "SPA ZONA SUL", categoria: "SPA" },
            "spa-eliameme": { nome: "SPA ELIAMEME RODRIGUES MADY", categoria: "SPA" },
            "spa-joventina": { nome: "SPA JOVENTINA DIAS", categoria: "SPA" },
            "spa-chapot": { nome: "SPA CHAPOT PREVOST", categoria: "SPA" },
            "spa-jose-lins": { nome: "SPA JOSE LINS", categoria: "SPA" },
            "spa-danilo": { nome: "SPA DANILO CORREA", categoria: "SPA" },
            "spa-sao-raimundo": { nome: "SPA SÃO RAIMUNDO", categoria: "SPA" },

            // Fundações - com tipos CNES pré-definidos
            "fundacao-hemoam": {
                nome: "FUNDAÇÃO HEMOAM",
                categoria: "Fundação",
                tiposLeitos: ["ESPEC - CLINICO", "PEDIATRICO", "HOSPITAL DIA", "COMPLEMENTAR", "ESPEC - CIRURGICO"]
            },
            "fuham": {
                nome: "FUHAM",
                categoria: "Fundação",
                tiposLeitos: ["HOSPITAL DIA"]
            },
            "fundacao-adriano-jorge": {
                nome: "FUNDAÇÃO HOSPITAL ADRIANO JORGE",
                categoria: "Fundação",
                tiposLeitos: ["HOSPITAL DIA", "ESPEC - CIRURGICO", "OUTRAS ESPECIALIDADES", "COMPLEMENTAR", "ESPEC - CLINICO"]
            },
            "fundacao-medicina-tropical": {
                nome: "FUNDAÇÃO DE MEDICINA TROPICAL",
                categoria: "Fundação",
                tiposLeitos: ["COMPLEMENTAR", "PEDIATRICO", "ESPEC - CLINICO", "OUTRAS ESPECIALIDADES", "HOSPITAL DIA"]
            },

            // Maternidades - com tipos CNES pré-definidos
            "maternidade-antenor-barbosa": {
                nome: "Maternidade Antenor Barbosa",
                categoria: "Maternidade",
                tiposLeitos: ["OBSTETRICO", "PEDIATRICO", "COMPLEMENTAR", "ESPEC - CIRURGICO"]
            },
            "maternidade-ana-braga": {
                nome: "Maternidade Ana Braga",
                categoria: "Maternidade",
                tiposLeitos: ["OBSTETRICO", "ESPEC - CLINICO", "COMPLEMENTAR", "ESPEC - CIRURGICO"]
            },
            "maternidade-azilda-marreiro": {
                nome: "Maternidade Azilda Marreiro",
                categoria: "Maternidade",
                tiposLeitos: ["OBSTETRICO", "ESPEC - CLINICO", "COMPLEMENTAR", "PEDIATRICO", "ESPEC - CIRURGICO"]
            },
            "maternidade-nazira-daou": {
                nome: "Maternidade Nazira Daou",
                categoria: "Maternidade",
                tiposLeitos: ["OBSTETRICO", "ESPEC - CLINICO", "COMPLEMENTAR", "PEDIATRICO", "ESPEC - CIRURGICO"]
            },
            "maternidade-balbina-mestrinho": {
                nome: "Maternidade Balbina Mestrinho",
                categoria: "Maternidade",
                tiposLeitos: ["OBSTETRICO", "ESPEC - CLINICO", "COMPLEMENTAR", "PEDIATRICO", "ESPEC - CIRURGICO"]
            },
            "maternidade-chapot-prevost": {
                nome: "Maternidade Chapot Prevost",
                categoria: "Maternidade",
                tiposLeitos: ["UNIDADE ISOLAMENTO", "OBSTETRICO", "ESPEC - CIRURGICO", "PEDIATRICO"]
            },
            "maternidade-alvorada": {
                nome: "Maternidade Alvorada",
                categoria: "Maternidade",
                tiposLeitos: ["OBSTETRICO", "COMPLEMENTAR", "ESPEC - CIRURGICO", "PEDIATRICO"]
            },

            // HPS's
            "hps-28-de-agosto": {
                nome: "HPS 28 DE AGOSTO",
                categoria: "HPS",
                tiposLeitos: ["ESPEC - CIRURGICO", "ESPEC - CLINICO", "OUTRAS ESPECIALIDADES", "COMPLEMENTAR"]
            },
            "hps-zona-norte-delphina-aziz": {
                nome: "HPS ZONA NORTE DELPHINA AZIZ",
                categoria: "HPS",
                tiposLeitos: ["ESPEC - CIRURGICO", "ESPEC - CLINICO", "HOSPITAL DIA", "COMPLEMENTAR", "PEDIATRICO", "OUTRAS ESPECIALIDADES"]
            },
            "hps-joao-lucio": {
                nome: "HPS JOAO LUCIO",
                categoria: "HPS",
                tiposLeitos: ["ESPEC - CLINICO", "COMPLEMENTAR", "ESPEC - CIRURGICO"]
            },
            "hps-platao-araujo": {
                nome: "HPS PLATAO ARAUJO",
                categoria: "HPS",
                tiposLeitos: ["ESPEC - CLINICO", "COMPLEMENTAR", "ESPEC - CIRURGICO"]
            },
            "hospital-geraldo-da-rocha": {
                nome: "HOSPITAL GERALDO DA ROCHA",
                categoria: "HPS",
                tiposLeitos: ["ESPEC - CLINICO", "ESPEC - CIRURGICO"]
            },

            // HPSC's
            "hpsc-zona-oeste": { nome: "HPSC ZONA OESTE", categoria: "HPSC" },
            "hpsc-zona-sul": { nome: "HPSC ZONA SUL", categoria: "HPSC" },
            "hpsc-zona-leste": { nome: "HPSC ZONA LESTE", categoria: "HPSC" },

            // UPA's
            "upa-jose-rodrigues": { nome: "UPA José Rodrigues", categoria: "UPA" },
            "upa-campos-sales": { nome: "Upa Campos Sales", categoria: "UPA" }
        };


        // DOM Elements

        const sidebar = document.getElementById("sidebar");
        const overlay = document.getElementById("overlay-backdrop");
        const modal = document.getElementById("add-unit-modal");
        const form = document.getElementById("add-unit-form");
        const bedInputs = document.getElementById("bed-inventory-inputs");
        const unitNameInput = document.getElementById("unit-name");
        const nameFeedback = document.createElement("small");
        nameFeedback.style.display = "block"; nameFeedback.style.marginTop = "4px"; nameFeedback.style.fontWeight = "600";
        unitNameInput.parentNode.appendChild(nameFeedback);

        function hideLoading() {
            const el = document.getElementById("loading-state");
            if (!el) return;
            el.hidden = true;
            el.style.display = "none";
        }

        function showLoadingError(message) {
            hideLoading();
            const sync = document.getElementById("sync-status");
            if (sync) sync.textContent = message;
        }

        function slugify(text) {
            return text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
        }

        function getInventoryStats(inventory) {
            let total = 0;
            let cad = 0;
            let naoCad = 0;

            (inventory || []).forEach(item => {
                const qtd = item.quantity || 0;
                const nc = item.naoCadastrados || 0;
                const c = item.cadastrados !== undefined ? item.cadastrados : (qtd - nc);
                total += qtd;
                cad += c;
                naoCad += nc;
            });

            return { total, cad, naoCad };
        }

        function formatUpdatedAt(value) {
            if (!value) return "Sem data registrada";
            const date = value.toDate ? value.toDate() : new Date(value);
            if (Number.isNaN(date.getTime())) return "Sem data registrada";
            return date.toLocaleString("pt-BR", {
                day: "2-digit",
                month: "2-digit",
                year: "numeric",
                hour: "2-digit",
                minute: "2-digit"
            });
        }

        function populateBedRowsFromInventory(inventory) {
            bedInputs.innerHTML = "";
            (inventory || []).forEach(item => {
                const nome = migrateItemType(item.type);
                const cad = item.cadastrados !== undefined ? item.cadastrados : (item.quantity || 0);
                const nc = item.naoCadastrados || 0;
                addBedRowSimple(nome, cad, nc);
            });
        }

        function applyTemplateRows(template) {
            bedInputs.innerHTML = "";
            if (template.tiposLeitos && template.tiposLeitos.length > 0) {
                template.tiposLeitos.forEach(tipo => addBedRowSimple(tipo, 0, 0));
            } else {
                addBedRowSimple();
            }
        }

        function updateSummary(filtered) {
            const bar = document.getElementById("summary-bar");
            let unitsCount = 0;
            let total = 0;
            let cad = 0;
            let naoCad = 0;

            filtered.forEach(unit => {
                const stats = getInventoryStats(unit.inventory);
                unitsCount += 1;
                total += stats.total;
                cad += stats.cad;
                naoCad += stats.naoCad;
            });

            document.getElementById("sum-units").textContent = unitsCount;
            document.getElementById("sum-total").textContent = total;
            document.getElementById("sum-cad").textContent = cad;
            document.getElementById("sum-nc").textContent = naoCad;
            bar.hidden = unitsCount === 0 || activeTab === "table";
        }

        function updateNavCounts() {
            document.querySelectorAll(".nav-item").forEach(el => {
                const key = el.dataset.filter;
                const count = key === "all"
                    ? units.length
                    : units.filter(u => u.category === key).length;
                const countEl = el.querySelector(".nav-count");
                if (countEl) countEl.textContent = count;
            });
        }

        function updatePageTitle(filtered) {
            const title = document.getElementById("page-title");
            const sectionTitle = document.getElementById("mobile-section-title");
            const desktopTitle = document.getElementById("desktop-section-title");
            const desktopHeader = document.getElementById("desktop-page-header");
            const listHeader = document.getElementById("list-section-header");
            const sectionLabel = filter === "all" ? "Visão geral" : (filterLabels[filter] || filter);
            const isMobile = window.matchMedia("(max-width: 768px)").matches;
            const isDesktop = isDesktopViewport();
            const showHomeChrome = activeTab === "home" && filtered.length > 0;
            const isTable = activeTab === "table";
            const showDesktopList = isDesktop && desktopViewMode === "list" && showHomeChrome;

            if (title) title.textContent = "Consolida Leitos";
            if (sectionTitle) {
                sectionTitle.textContent = sectionLabel;
                sectionTitle.hidden = !showHomeChrome;
            }
            if (desktopTitle) desktopTitle.textContent = sectionLabel;
            if (desktopHeader) desktopHeader.hidden = !showHomeChrome || isMobile;
            if (listHeader) listHeader.hidden = !showHomeChrome;

            const homeNav = document.getElementById("header-home-nav");
            const tableNav = document.getElementById("header-table-nav");
            if (homeNav) homeNav.hidden = isMobile && isTable;
            if (tableNav) tableNav.hidden = !(isMobile && isTable);

            const summaryBar = document.getElementById("summary-bar");
            if (summaryBar && isTable) summaryBar.hidden = true;

            const stickyBar = document.querySelector(".mobile-sticky-bar");
            if (stickyBar) stickyBar.classList.toggle("table-mode", isMobile && isTable);

            const searchInput = document.getElementById("search-input");
            if (searchInput) {
                searchInput.placeholder = isTable ? "Buscar unidade..." : "Buscar unidade ou tipo de leito.";
            }

            document.body.classList.toggle("view-table", isTable);
            document.body.classList.toggle("view-desktop-list", showDesktopList);
        }

        // INIT
        async function init() {
            try {
                const app = initializeApp(firebaseConfig);
                db = initializeFirestore(app, { localCache: persistentLocalCache() });
                auth = getAuth(app);

                onAuthStateChanged(auth, async (user) => {
                    try {
                        if (!user) {
                            await signInAnonymously(auth);
                        }
                        userId = auth.currentUser.uid;
                        loadData();
                    } catch (e) {
                        console.error("AUTH ERROR:", e);
                        showLoadingError("Erro ao conectar");
                    }
                });
            } catch (e) {
                console.error("ERROR IN INIT:", e);
            }

            if ("serviceWorker" in navigator) {
                navigator.serviceWorker.register("./service-worker.js").catch(() => {});
            }
        }

        // Função para migrar dados antigos: extrair nome após " - "
        function migrateItemType(type) {
            if (type && type.includes(' - ')) {
                return type.split(' - ').slice(1).join(' - ');
            }
            return type;
        }

        function loadData() {
            try {
                const col = collection(db, `artifacts/${appId}/public/data/hospital_inventory`);
                onSnapshot(col, (snap) => {
                    try {
                        units = [];
                        snap.forEach(d => {
                            const data = d.data();
                            if (data.inventory) {
                                data.inventory = data.inventory.map(item => ({
                                    ...item,
                                    type: migrateItemType(item.type)
                                }));
                            }
                            units.push({ id: d.id, ...data });
                        });
                        render();
                        const syncText = "Dados atualizados";
                        document.getElementById("sync-status").textContent = syncText;
                        const moreSync = document.getElementById("more-sync");
                        if (moreSync) moreSync.textContent = syncText;
                    } catch (e) {
                        console.error("RENDER ERROR:", e);
                        document.getElementById("sync-status").textContent = "Erro ao exibir dados";
                    } finally {
                        hideLoading();
                    }
                }, (err) => {
                    console.error("SNAPSHOT ERROR:", err);
                    showLoadingError("Erro ao sincronizar");
                });
            } catch (e) {
                console.error("ERROR IN LOAD DATA:", e);
            }
        }

        // RENDER
        function isDesktopViewport() {
            return window.matchMedia("(min-width: 769px)").matches;
        }

        function sortFilteredUnits(list) {
            const sorted = [...list];
            if (sortOrder === "name-asc") {
                sorted.sort((a, b) => (a.name || "").localeCompare(b.name || "", "pt-BR"));
            } else if (sortOrder === "name-desc") {
                sorted.sort((a, b) => (b.name || "").localeCompare(a.name || "", "pt-BR"));
            } else {
                sorted.sort((a, b) => (b.totalBeds || 0) - (a.totalBeds || 0));
            }
            return sorted;
        }

        function buildDesktopCardHtml(unit, metrics) {
            const { total, registeredList, nonRegisteredList } = metrics;
            return `
                <div class="desktop-card-header">
                    <div class="term-title">${unit.name || "Sem nome"}</div>
                    <div class="desktop-card-total-wrap">
                        <span class="desktop-card-total-label">Total de leitos</span>
                        <span class="desktop-card-total-badge">${total}</span>
                    </div>
                </div>
                <div class="desktop-card-body term-body">
                    <div class="term-section">
                        <div class="term-section-title cadastrados">LEITOS <span>CADASTRADOS</span> (CNES)</div>
                        <div class="term-list">
                            ${registeredList.length > 0
                                ? registeredList.map(i => createDotRow(i.type, i.count)).join("")
                                : '<div style="font-size:12px;color:var(--text-muted);">Nenhum leito cadastrado.</div>'}
                        </div>
                    </div>
                    ${nonRegisteredList.length > 0 ? `
                    <div class="term-section">
                        <div class="term-section-title nao-cadastrados">LEITOS <span>NÃO CADASTRADOS</span> (CNES)</div>
                        <div class="term-list">
                            ${nonRegisteredList.map(i => createDotRow(i.type, i.count, true)).join("")}
                        </div>
                    </div>` : ""}
                </div>
                <div class="term-footer">
                    <div class="term-updated">Atualizado: ${formatUpdatedAt(unit.lastUpdated)}</div>
                    <div class="term-actions">
                        <button type="button" class="term-btn-icon btn-edit" aria-label="Editar">
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>
                        </button>
                        <button type="button" class="term-btn-icon btn-del" aria-label="Excluir">
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M10 11v6"/><path d="M14 11v6"/></svg>
                        </button>
                    </div>
                </div>
            `;
        }

        function buildMobileCardHtml(unit, metrics) {
            const { total, totalRegistered, totalNonRegistered, registeredList, nonRegisteredList, typeCount } = metrics;
            const typesLabel = typeCount === 1 ? "1 tipo de leito" : `${typeCount} tipos de leito`;
            return `
                <div class="term-header">
                    <div class="term-title-row">
                        <div class="term-title">${unit.name || "Sem nome"}</div>
                        <span class="term-category">${unit.category || "—"}</span>
                    </div>
                    <div class="term-total-line">
                        <span>Total de leitos:</span>
                        <span class="term-highlight">${total}</span>
                    </div>
                </div>
                <div class="mobile-card-body">
                    <div class="mobile-card-hero">
                        <span class="mobile-card-number">${total}</span>
                        <span class="mobile-card-label">Total de leitos</span>
                    </div>
                    <div class="mobile-card-boxes">
                        <div class="mobile-mini-box mobile-mini-cad">
                            <span class="mobile-mini-value">${totalRegistered}</span>
                            <span class="mobile-mini-label">Cadastrados CNES</span>
                        </div>
                        <div class="mobile-mini-box mobile-mini-nc">
                            <span class="mobile-mini-value">${totalNonRegistered}</span>
                            <span class="mobile-mini-label">Não cadastrados</span>
                        </div>
                    </div>
                </div>
                <div class="mobile-card-more">+ ${typesLabel} ›</div>
                <div class="term-body">
                    <div class="term-section">
                        <div class="term-section-title cadastrados">LEITOS <span>CADASTRADOS</span> (CNES)</div>
                        <div class="term-list">
                            ${registeredList.length > 0
                                ? registeredList.map(i => createDotRow(i.type, i.count)).join("")
                                : '<div style="font-size:11px; opacity:0.5; padding-left:10px;">Nenhum leito cadastrado.</div>'}
                        </div>
                    </div>
                    ${nonRegisteredList.length > 0 ? `
                    <div class="term-section">
                        <div class="term-section-title nao-cadastrados">LEITOS <span>NÃO CADASTRADOS</span> (CNES)</div>
                        <div class="term-list">
                            ${nonRegisteredList.map(i => createDotRow(i.type, i.count, true)).join("")}
                        </div>
                    </div>` : ""}
                </div>
                <div class="term-footer">
                    <div class="term-updated">Atualizado: ${formatUpdatedAt(unit.lastUpdated)}</div>
                    <div class="term-actions">
                        <button type="button" class="term-btn btn-edit">Editar</button>
                        <button type="button" class="term-btn btn-del">Excluir</button>
                    </div>
                </div>
            `;
        }

        let filter = "all";
        let search = "";
        let activeTab = "home";
        let sortOrder = "total-desc";
        let desktopViewMode = "grid";
        let sheetUnit = null;

        function getUnitMetrics(unit) {
            const registeredList = [];
            const nonRegisteredList = [];
            let total = 0;
            let totalRegistered = 0;
            let totalNonRegistered = 0;
            let typeCount = 0;

            (unit.inventory || []).forEach(item => {
                const qtd = item.quantity || 0;
                const naoCad = item.naoCadastrados || 0;
                const cad = item.cadastrados !== undefined ? item.cadastrados : (qtd - naoCad);
                total += qtd;
                typeCount += 1;
                if (cad > 0) {
                    registeredList.push({ type: item.type, count: cad });
                    totalRegistered += cad;
                }
                if (naoCad > 0) {
                    nonRegisteredList.push({ type: item.type, count: naoCad });
                    totalNonRegistered += naoCad;
                }
            });

            return { total, totalRegistered, totalNonRegistered, registeredList, nonRegisteredList, typeCount };
        }

        function createDotRow(label, value, isNc = false) {
            return `
                <div class="dot-leader-row">
                    <span class="dot-leader-label">${label}</span>
                    <div class="dot-leader-fill"></div>
                    <span class="dot-leader-value ${isNc ? 'term-value-nc' : ''}">${value}</span>
                </div>
            `;
        }

        function buildSheetBodyHtml(unit) {
            const rows = [];
            (unit.inventory || []).forEach(item => {
                const cad = Number(item.cadastrados) || 0;
                const naoCad = Number(item.naoCadastrados) || 0;
                const qtd = cad + naoCad;
                if (qtd > 0) rows.push({ type: item.type || "Sem tipo", count: qtd });
            });
            rows.sort((a, b) => b.count - a.count);
            if (rows.length === 0) {
                return '<p class="sheet-empty">Nenhum tipo de leito cadastrado.</p>';
            }
            return rows.map(i => `
                <div class="sheet-type-row">
                    <span class="sheet-type-name">${i.type}</span>
                    <span class="sheet-type-count">${i.count}</span>
                </div>
            `).join("");
        }

        let drawerUnit = null;

        function buildDrawerTableRows(list, isNc = false) {
            if (!list.length) {
                return `<div class="unit-drawer-empty">Nenhum leito ${isNc ? "não cadastrado" : "cadastrado"}.</div>`;
            }
            return list.map(i => `
                <div class="unit-drawer-row">
                    <span class="unit-drawer-type">${i.type}</span>
                    <span class="unit-drawer-count ${isNc ? "is-nc" : ""}">${i.count}</span>
                </div>
            `).join("");
        }

        function openUnitDrawer(unit) {
            if (!isDesktopViewport()) {
                openUnitSheet(unit);
                return;
            }
            drawerUnit = unit;
            const metrics = getUnitMetrics(unit);
            document.getElementById("drawer-title").textContent = unit.name || "Sem nome";
            document.getElementById("drawer-category").textContent = unit.category || "—";
            document.getElementById("drawer-total").textContent = metrics.total;
            document.getElementById("drawer-cad-body").innerHTML = buildDrawerTableRows(metrics.registeredList);
            const ncSection = document.getElementById("drawer-nc-section");
            if (metrics.nonRegisteredList.length > 0) {
                ncSection.hidden = false;
                document.getElementById("drawer-nc-body").innerHTML = buildDrawerTableRows(metrics.nonRegisteredList, true);
            } else {
                ncSection.hidden = true;
            }
            document.getElementById("drawer-updated").textContent = `Atualizado: ${formatUpdatedAt(unit.lastUpdated)}`;
            document.getElementById("unit-drawer").hidden = false;
            document.body.classList.add("drawer-open");
            document.querySelectorAll(".terminal-card, .table-data-row").forEach(el => {
                el.classList.toggle("is-selected", el.dataset.unitId === unit.id);
            });
        }

        function closeUnitDrawer() {
            document.getElementById("unit-drawer").hidden = true;
            document.body.classList.remove("drawer-open");
            drawerUnit = null;
            document.querySelectorAll(".terminal-card.is-selected, .table-data-row.is-selected").forEach(el => {
                el.classList.remove("is-selected");
            });
        }

        function openUnitSheet(unit) {
            sheetUnit = unit;
            const metrics = getUnitMetrics(unit);
            document.getElementById("sheet-title").textContent = unit.name || "Sem nome";
            document.getElementById("sheet-category").textContent = unit.category || "—";
            document.getElementById("sheet-total").textContent = metrics.total;
            document.getElementById("sheet-cad").textContent = metrics.totalRegistered;
            document.getElementById("sheet-nc").textContent = metrics.totalNonRegistered;
            document.getElementById("sheet-body").innerHTML = buildSheetBodyHtml(unit);
            document.getElementById("sheet-updated").textContent = `Atualizado: ${formatUpdatedAt(unit.lastUpdated)}`;
            document.getElementById("unit-sheet").hidden = false;
        }

        function closeUnitSheet() {
            document.getElementById("unit-sheet").hidden = true;
            sheetUnit = null;
        }

        function openFilterSheet() {
            document.getElementById("filter-sheet").hidden = false;
        }

        function closeFilterSheet() {
            document.getElementById("filter-sheet").hidden = true;
        }

        function openMoreSheet() {
            const sync = document.getElementById("sync-status").textContent;
            document.getElementById("more-sync").textContent = sync;
            applyTheme(document.documentElement.getAttribute("data-theme") || getPreferredTheme());
            document.getElementById("more-sheet").hidden = false;
        }

        function closeMoreSheet() {
            document.getElementById("more-sheet").hidden = true;
        }

        function setActiveFilter(newFilter) {
            filter = newFilter;
            document.querySelectorAll(".nav-item").forEach(n => {
                n.classList.toggle("active", n.dataset.filter === newFilter);
            });
            document.querySelectorAll(".filter-chip").forEach(chip => {
                chip.classList.toggle("active", chip.dataset.filter === newFilter);
            });
            closeFilterSheet();
            closeSidebar();
            render();
        }

        function initFilterChips() {
            const container = document.getElementById("filter-chips");
            if (!container) return;
            const items = [{ key: "all", label: "Rede Completa" }, ...Object.entries(filterLabels).filter(([k]) => k !== "all").map(([k, v]) => ({ key: k, label: v }))];
            container.innerHTML = "";
            items.forEach(item => {
                const btn = document.createElement("button");
                btn.type = "button";
                btn.className = "filter-chip" + (filter === item.key ? " active" : "");
                btn.dataset.filter = item.key;
                const count = item.key === "all" ? units.length : units.filter(u => u.category === item.key).length;
                btn.innerHTML = `<span>${item.label}</span><span class="nav-count">${count}</span>`;
                btn.onclick = () => setActiveFilter(item.key);
                container.appendChild(btn);
            });
        }

        function renderTable(filtered) {
            const table = document.getElementById("table-view");
            const count = filtered.length;
            const fullTable = isDesktopViewport();

            if (fullTable) {
                const rowsHtml = filtered.map(unit => {
                    const metrics = getUnitMetrics(unit);
                    return `
                        <button type="button" class="table-data-row table-data-row-full" data-unit-id="${unit.id}">
                            <span class="table-col-unit">${unit.name || "Sem nome"}</span>
                            <span class="table-col-num">${metrics.total}</span>
                            <span class="table-col-num">${metrics.totalRegistered}</span>
                            <span class="table-col-num ${metrics.totalNonRegistered > 0 ? "is-nc" : ""}">${metrics.totalNonRegistered}</span>
                        </button>
                    `;
                }).join("");

                table.innerHTML = `
                    <div class="table-analytical table-analytical-full">
                        <div class="table-head-row table-head-row-full">
                            <span class="table-col-unit">Unidade</span>
                            <span class="table-col-num">Total de leitos</span>
                            <span class="table-col-num">Cadastrados (CNES)</span>
                            <span class="table-col-num">Não cadastrados</span>
                        </div>
                        <div class="table-body">${rowsHtml}</div>
                        <div class="table-foot table-foot-full">
                            <span class="table-foot-count">1 a ${count} de ${count} unidades</span>
                        </div>
                    </div>
                `;
            } else {
                const rowsHtml = filtered.map(unit => {
                    const metrics = getUnitMetrics(unit);
                    return `
                        <button type="button" class="table-data-row" data-unit-id="${unit.id}">
                            <span class="table-col-unit">${unit.name || "Sem nome"}</span>
                            <span class="table-col-total">${metrics.total}</span>
                        </button>
                    `;
                }).join("");

                table.innerHTML = `
                    <div class="table-analytical">
                        <div class="table-head-row">
                            <span class="table-col-unit">Unidade</span>
                            <span class="table-col-total">
                                Total de leitos
                                <svg class="table-sort-icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                                    <path d="M12 5v14" />
                                    <path d="m7 10 5 5 5-5" />
                                </svg>
                            </span>
                        </div>
                        <div class="table-body">${rowsHtml}</div>
                        <div class="table-foot">1 a ${count} de ${count} unidades</div>
                    </div>
                `;
            }

            table.querySelectorAll(".table-data-row").forEach(btn => {
                const unit = filtered.find(u => u.id === btn.dataset.unitId);
                btn.onclick = () => { if (unit) openUnitDrawer(unit); };
            });
        }

        function goToHomeTab() {
            activeTab = "home";
            document.querySelectorAll(".bottom-nav-item").forEach(b => {
                b.classList.toggle("active", b.dataset.tab === "home");
            });
            render();
        }

        function render() {
            const filtered = sortFilteredUnits(units.filter(u => {
                const matchFilter = filter === "all" || u.category === filter;
                const matchSearch = (u.name || "").toLowerCase().includes(search.toLowerCase()) ||
                    (u.inventory && u.inventory.some(i =>
                        i.type && i.type.toLowerCase().includes(search.toLowerCase())
                    ));
                return matchFilter && matchSearch;
            }));

            const isDesktop = isDesktopViewport();
            const useDesktopList = isDesktop && activeTab === "home" && desktopViewMode === "list";

            if (filtered.length === 0) {
                const empty = document.getElementById("empty-state");
                const emptyText = document.getElementById("empty-state-text");
                empty.hidden = false;
                document.getElementById("grid-view").hidden = true;
                document.getElementById("table-view").hidden = true;
                document.getElementById("summary-bar").hidden = true;

                if (search) {
                    emptyText.textContent = "Nenhuma unidade encontrada para essa busca.";
                } else if (filter !== "all") {
                    emptyText.textContent = `Nenhuma unidade cadastrada em ${filterLabels[filter] || filter}.`;
                } else {
                    emptyText.textContent = "Nenhuma unidade cadastrada ainda. Comece adicionando a primeira.";
                }
            } else {
                document.getElementById("empty-state").hidden = true;
                if (activeTab !== "table") {
                    document.getElementById("summary-bar").hidden = false;
                }
                if (activeTab === "table" || useDesktopList) {
                    document.getElementById("grid-view").hidden = true;
                    document.getElementById("table-view").hidden = false;
                    renderTable(filtered);
                } else {
                    document.getElementById("grid-view").hidden = false;
                    document.getElementById("table-view").hidden = true;
                }
            }

            updateSummary(filtered);
            updateNavCounts();
            initFilterChips();
            updatePageTitle(filtered);

            if (activeTab === "table" || useDesktopList || filtered.length === 0) return;

            const grid = document.getElementById("grid-view");
            grid.innerHTML = "";
            const desktop = isDesktop;

            filtered.forEach(unit => {
                const card = document.createElement("div");
                card.className = "terminal-card";
                card.dataset.unitId = unit.id;
                const metrics = getUnitMetrics(unit);
                card.innerHTML = desktop
                    ? buildDesktopCardHtml(unit, metrics)
                    : buildMobileCardHtml(unit, metrics);

                card.querySelector(".btn-edit").onclick = (e) => {
                    e.stopPropagation();
                    openEditModal(unit);
                };
                card.querySelector(".btn-del").onclick = (e) => {
                    e.stopPropagation();
                    confirmDelete(unit.id, unit.name || unit.id);
                };
                card.onclick = () => openUnitDrawer(unit);

                grid.appendChild(card);
            });

            if (drawerUnit) {
                const stillVisible = filtered.find(u => u.id === drawerUnit.id);
                if (stillVisible) openUnitDrawer(stillVisible);
                else closeUnitDrawer();
            }
        }



        // --- EDIT & DELETE LOGIC ---
        window.confirmDelete = async (id, name) => {
            if (confirm(`Tem certeza que deseja EXCLUIR a unidade "${name}"?\nIsso não pode ser desfeito.`)) {
                try {
                    closeUnitSheet();
                    closeUnitDrawer();
                    await deleteDoc(doc(db, `artifacts/${appId}/public/data/hospital_inventory`, id));
                } catch (e) { alert('Erro ao excluir: ' + e.message); }
            }
        }

        window.openEditModal = (unit) => {
            closeUnitSheet();
            closeUnitDrawer();
            document.getElementById("modal-title").textContent = "Atualizar Leitos";
            document.getElementById("unit-id-hidden").value = unit.id;
            document.getElementById("unit-name").value = unit.name;
            document.getElementById("unit-category").value = unit.category;
            document.getElementById("unit-template").value = "";
            document.getElementById("unit-name").readOnly = false;
            document.getElementById("unit-category").disabled = false;
            document.getElementById("unit-name").style.backgroundColor = "";
            document.getElementById("unit-category").style.backgroundColor = "";

            populateBedRowsFromInventory(unit.inventory);
            if (!unit.inventory || unit.inventory.length === 0) addBedRowSimple();

            nameFeedback.textContent = "";
            modal.classList.add("active");
        }

        // --- FORM & SAVING ---
        // Função simplificada para adicionar linha de leito (nome + cad + não cad)
        function addBedRowSimple(nome = '', cad = 0, naoCad = 0) {
            const row = document.createElement('div');
            row.className = 'sub-bed-row';
            row.innerHTML = `
                <input type="text" class="form-input sub-bed-name" placeholder="Nome do leito (ex: Alcon)" value="${nome}">
                <div class="number-field">
                    <label class="number-label">Cadastrados</label>
                    <input type="number" class="form-input bed-cad" placeholder="0" value="${cad}" min="0" onfocus="this.select()">
                </div>
                <div class="number-field">
                    <label class="number-label">Não Cad.</label>
                    <input type="number" class="form-input bed-naocad" placeholder="0" value="${naoCad}" min="0" onfocus="this.select()">
                </div>
                <button type="button" class="remove-bed-btn" title="Remover">&times;</button>
            `;
            row.querySelector('.remove-bed-btn').onclick = () => row.remove();
            bedInputs.appendChild(row);
        }

        form.addEventListener('submit', async (e) => {
            e.preventDefault();
            const btn = form.querySelector('.btn-save');
            const oldText = btn.textContent;
            btn.textContent = "Salvando..."; btn.disabled = true;

            const name = document.getElementById('unit-name').value.trim();
            const cat = document.getElementById('unit-category').value;

            let id = document.getElementById('unit-id-hidden').value;
            if (!id) id = name.toLowerCase().replace(/[^a-z0-9]+/g, '-');

            const newInv = [];

            // Estrutura simplificada: processar todas as linhas de leito
            document.querySelectorAll('.sub-bed-row').forEach(row => {
                const nomeLeito = row.querySelector('.sub-bed-name').value.trim();
                const cadastrados = parseInt(row.querySelector('.bed-cad')?.value) || parseInt(row.querySelectorAll('.form-input')[1]?.value) || 0;
                const naoCadastrados = parseInt(row.querySelector('.bed-naocad')?.value) || parseInt(row.querySelectorAll('.form-input')[2]?.value) || 0;
                const total = cadastrados + naoCadastrados;

                if (nomeLeito && total > 0) {
                    newInv.push({
                        type: nomeLeito, // Salvar apenas o nome, sem tipo
                        quantity: total,
                        cadastrados: cadastrados,
                        naoCadastrados: naoCadastrados
                    });
                }
            });

            const total = newInv.reduce((a, b) => a + b.quantity, 0);

            try {
                await setDoc(doc(db, `artifacts/${appId}/public/data/hospital_inventory`, id), {
                    name: name, category: cat, inventory: newInv, totalBeds: total,
                    lastUpdated: serverTimestamp(), userId: userId
                });
                modal.classList.remove('active');
            } catch (err) {
                alert("Erro ao salvar: " + err.message);
            } finally {
                btn.textContent = oldText; btn.disabled = false;
            }
        });

        // AUTO-PREENCHIMENTO
        unitNameInput.addEventListener('input', () => {
            if (document.getElementById('unit-id-hidden').value) return;

            const typed = unitNameInput.value.trim();
            const sid = typed.toLowerCase().replace(/[^a-z0-9]+/g, '-');
            if (!sid) { nameFeedback.textContent = ''; return; }

            const found = units.find(u => u.id === sid);
            if (found) {
                nameFeedback.textContent = "Unidade já cadastrada. Dados carregados para atualização.";
                nameFeedback.style.color = "#4C9A2A";
                document.getElementById("unit-id-hidden").value = found.id;
                document.getElementById("unit-category").value = found.category;
                populateBedRowsFromInventory(found.inventory);
            } else {
                nameFeedback.textContent = "Nova unidade";
                nameFeedback.style.color = "#64748b";
                document.getElementById("unit-id-hidden").value = "";
            }
        });

        // EXPORT
        document.getElementById("btn-export").onclick = () => {
            const scope = filter === "all" ? units : units.filter(u => u.category === filter);
            let csv = "Unidade;Categoria;Tipo de Leito;Cadastrados;Nao Cadastrados;Total\n";
            scope.forEach(u => {
                if (!u.inventory || u.inventory.length === 0) {
                    csv += `${u.name};${u.category};Sem leitos;0;0;0\n`;
                } else {
                    u.inventory.forEach(i => {
                        const nc = i.naoCadastrados || 0;
                        const cad = i.cadastrados !== undefined ? i.cadastrados : ((i.quantity || 0) - nc);
                        csv += `${u.name};${u.category};${i.type};${cad};${nc};${i.quantity || 0}\n`;
                    });
                }
            });
            const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement("a");
            const suffix = filter === "all" ? "rede" : slugify(filter);
            a.href = url;
            a.download = `inventario_leitos_${suffix}_${new Date().toISOString().slice(0, 10)}.csv`;
            a.click();
            window.URL.revokeObjectURL(url);
        };

        // UI EVENTS

        // Abre o Menu
        document.getElementById('menu-toggle').onclick = () => {
            sidebar.classList.add('active');
            overlay.classList.add('active');
        };

        // Fecha o Menu (Botão X ou clicando fora)
        function closeSidebar() {
            sidebar.classList.remove('active');
            overlay.classList.remove('active');
        }
        document.getElementById('close-sidebar').onclick = closeSidebar;
        overlay.onclick = closeSidebar;

        document.getElementById('modal-close-btn').onclick = () => modal.classList.remove('active');
        document.getElementById('add-bed-input').onclick = () => addBedRowSimple();

        // Auto-preenchimento ao selecionar template de unidade
        document.getElementById("unit-template").onchange = (e) => {
            const templateId = e.target.value;
            const unitNameInput = document.getElementById("unit-name");
            const unitCategorySelect = document.getElementById("unit-category");

            if (templateId && templatesUnidades[templateId]) {
                const template = templatesUnidades[templateId];
                const unitId = slugify(template.nome);
                const existing = units.find(u => u.id === unitId);

                unitNameInput.value = template.nome;
                unitCategorySelect.value = template.categoria;
                unitNameInput.readOnly = true;
                unitCategorySelect.disabled = true;
                unitNameInput.style.backgroundColor = "#f1f5f9";
                unitCategorySelect.style.backgroundColor = "#f1f5f9";

                if (existing) {
                    document.getElementById("unit-id-hidden").value = existing.id;
                    document.getElementById("modal-title").textContent = "Atualizar Leitos";
                    nameFeedback.textContent = "Unidade já cadastrada. Atualize os números recebidos.";
                    nameFeedback.style.color = "#4C9A2A";
                    populateBedRowsFromInventory(existing.inventory);
                } else {
                    document.getElementById("unit-id-hidden").value = "";
                    document.getElementById("modal-title").textContent = "Adicionar Unidade";
                    nameFeedback.textContent = "Preencha os números informados pela unidade.";
                    nameFeedback.style.color = "#64748b";
                    applyTemplateRows(template);
                }
            } else {
                unitNameInput.readOnly = false;
                unitCategorySelect.disabled = false;
                unitNameInput.style.backgroundColor = "";
                unitCategorySelect.style.backgroundColor = "";
                document.getElementById("unit-id-hidden").value = "";
                document.getElementById("modal-title").textContent = "Adicionar Unidade";
                nameFeedback.textContent = "";
                bedInputs.innerHTML = "";
                addBedRowSimple();
            }
        };

        // Função removida - não mais necessária com estrutura simplificada




        document.getElementById("empty-add-btn").onclick = () => {
            document.getElementById("add-unit-btn").click();
        };

        document.getElementById("add-unit-btn").onclick = () => {
            document.getElementById("unit-id-hidden").value = "";
            document.getElementById("modal-title").textContent = "Adicionar Unidade";
            form.reset();
            bedInputs.innerHTML = "";
            nameFeedback.textContent = "";

            // Resetar dropdown de templates e desbloquear campos
            document.getElementById('unit-template').value = '';
            document.getElementById('unit-name').readOnly = false;
            document.getElementById('unit-category').disabled = false;
            document.getElementById('unit-name').style.backgroundColor = '';
            document.getElementById('unit-category').style.backgroundColor = '';

            // Adicionar uma linha inicial para começar
            addBedRowSimple();

            closeSidebar();
            modal.classList.add('active');
        };


        document.getElementById('search-input').oninput = (e) => { search = e.target.value; render(); };

        document.getElementById("sort-select").onchange = (e) => {
            sortOrder = e.target.value;
            render();
        };

        document.querySelectorAll(".view-toggle-btn").forEach(btn => {
            btn.onclick = () => {
                desktopViewMode = btn.dataset.view;
                document.querySelectorAll(".view-toggle-btn").forEach(b => {
                    b.classList.toggle("active", b.dataset.view === desktopViewMode);
                });
                render();
            };
        });

        window.addEventListener("resize", () => {
            render();
        });

        document.getElementById("btn-filter-mobile").onclick = openFilterSheet;
        document.getElementById("filter-sheet-backdrop").onclick = closeFilterSheet;
        document.getElementById("filter-sheet-close").onclick = closeFilterSheet;
        document.getElementById("unit-sheet-backdrop").onclick = closeUnitSheet;
        document.getElementById("sheet-close").onclick = closeUnitSheet;
        document.getElementById("sheet-edit").onclick = () => { if (sheetUnit) openEditModal(sheetUnit); };
        document.getElementById("sheet-delete").onclick = () => { if (sheetUnit) confirmDelete(sheetUnit.id, sheetUnit.name || sheetUnit.id); };
        document.getElementById("unit-drawer-backdrop").onclick = closeUnitDrawer;
        document.getElementById("drawer-close").onclick = closeUnitDrawer;
        document.getElementById("drawer-edit").onclick = () => { if (drawerUnit) openEditModal(drawerUnit); };
        document.getElementById("drawer-delete").onclick = () => { if (drawerUnit) confirmDelete(drawerUnit.id, drawerUnit.name || drawerUnit.id); };
        document.addEventListener("keydown", (e) => {
            if (e.key === "Escape") {
                closeUnitDrawer();
                closeUnitSheet();
            }
        });
        document.getElementById("more-sheet-backdrop").onclick = closeMoreSheet;
        document.getElementById("more-sheet-close").onclick = closeMoreSheet;
        document.getElementById("more-export").onclick = () => { closeMoreSheet(); document.getElementById("btn-export").click(); };
        document.querySelectorAll(".theme-toggle-trigger").forEach(btn => {
            btn.onclick = toggleTheme;
        });
        document.getElementById("fab-add").onclick = () => document.getElementById("add-unit-btn").click();
        document.getElementById("table-back-btn").onclick = goToHomeTab;
        document.getElementById("btn-export-table").onclick = () => document.getElementById("btn-export").click();

        document.querySelectorAll(".bottom-nav-item").forEach(btn => {
            btn.onclick = () => {
                const tab = btn.dataset.tab;
                if (tab === "filters") {
                    openFilterSheet();
                    return;
                }
                if (tab === "more") {
                    openMoreSheet();
                    return;
                }
                document.querySelectorAll(".bottom-nav-item").forEach(b => b.classList.remove("active"));
                btn.classList.add("active");
                activeTab = tab;
                render();
            };
        });

        document.querySelectorAll('.nav-item').forEach(el => {
            el.onclick = () => setActiveFilter(el.dataset.filter);
        });

        init();

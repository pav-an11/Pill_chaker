document.addEventListener('DOMContentLoaded', () => {
    // Re-initialize lucide icons just in case
    if (typeof lucide !== 'undefined') {
        lucide.createIcons();
    }

    const form = document.getElementById('dosageForm');
    const submitBtn = document.getElementById('submitBtn');
    const btnText = submitBtn.querySelector('.btn-text');
    const loader = submitBtn.querySelector('.loader');
    
    const resultsCard = document.getElementById('resultsCard');
    const emptyState = document.getElementById('emptyState');
    
    const errorMessage = document.getElementById('error-message');
    const errorTextSpan = document.getElementById('error-text');

    // Result elements
    const resMedicineQuery = document.getElementById('res-medicine-query');
    const resMedicine = document.getElementById('res-medicine');
    const resGeneric = document.getElementById('res-generic');
    const resBmi = document.getElementById('res-bmi');
    const resDose = document.getElementById('res-dose');
    const resPurpose = document.getElementById('res-purpose');
    const resUsage = document.getElementById('res-usage');
    const resWarnings = document.getElementById('res-warnings');
    const resAdverse = document.getElementById('res-adverse');
    const resInteractions = document.getElementById('res-interactions');
    const resPrecautions = document.getElementById('res-precautions');
    const resPregnancy = document.getElementById('res-pregnancy');
    
    // Show More Elements
    const showMoreBtn = document.getElementById('showMoreBtn');
    const showMoreBtnText = document.getElementById('showMoreBtnText');
    const showMoreIcon = document.getElementById('showMoreIcon');
    const expandedContainer = document.getElementById('expandedDataContainer');
    
    // History Elements
    const historyDrawer = document.getElementById('historyDrawer');
    const historyList = document.getElementById('historyList');
    const drawerOverlay = document.getElementById('drawerOverlay');
    const historyToggleDesktop = document.getElementById('historyToggleDesktop');
    const historyToggleMobile = document.getElementById('historyToggleMobile');
    const closeHistoryBtn = document.getElementById('closeHistory');
    const clearHistoryBtn = document.getElementById('clearHistory');
    const printReportBtn = document.getElementById('printReportBtn');
    
    let currentRawData = null;
    let isExpanded = false;
    let history = JSON.parse(localStorage.getItem('doseiq_history') || '[]');

    // Remove hidden utility and use display flex/none for transitions
    const showResults = () => {
        emptyState.classList.add('hidden');
        resultsCard.classList.remove('hidden');
    }

    const hideResults = () => {
        resultsCard.classList.add('hidden');
        emptyState.classList.remove('hidden');
        // Reset expanded state
        isExpanded = false;
        expandedContainer.classList.add('hidden');
        showMoreBtnText.textContent = "View Full FDA Data Manifest";
        showMoreIcon.style.transform = "rotate(0deg)";
        
        // Reset tabs to default (Clinical)
        document.querySelectorAll('.tab-trigger').forEach(t => t.classList.remove('active'));
        const clinicalTab = document.querySelector('[data-tab="clinical"]');
        if (clinicalTab) clinicalTab.classList.add('active');
        
        document.querySelectorAll('.tab-pane').forEach(p => p.classList.add('hidden'));
        const clinicalPane = document.getElementById('tab-clinical');
        if (clinicalPane) clinicalPane.classList.remove('hidden');
    }

    form.addEventListener('submit', async (e) => {
        e.preventDefault();

        // Get inputs
        const height = document.getElementById('height').value;
        const weight = document.getElementById('weight').value;
        const age = document.getElementById('age').value;
        const medicine = document.getElementById('medicine').value;

        // Reset UI
        errorMessage.classList.add('hidden');
        hideResults();
        
        // Show loading state
        submitBtn.disabled = true;
        btnText.classList.add('opacity-0');
        loader.classList.remove('hidden');

        try {
            const response = await fetch('/api/calculate-dosage', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    height: parseFloat(height),
                    weight: parseFloat(weight),
                    age: parseInt(age),
                    medicine: medicine
                })
            });

            const data = await response.json();

            if (!response.ok) {
                let errorText = 'An error occurred. Please try again.';
                if (data.errors && Array.isArray(data.errors)) {
                    errorText = data.errors.map(err => err.msg).join(' | ');
                } else if (data.error) {
                    errorText = data.error;
                }
                throw new Error(errorText);
            }

            // Populate results
            resMedicineQuery.textContent = medicine; // User's original query
            resBmi.textContent = data.bmi;
            
            resMedicine.textContent = data.medicine; // FDA brand name
            resGeneric.textContent = data.generic_name;
            resDose.textContent = data.estimated_dose;
            
            resPurpose.textContent = data.api_data.purpose;
            resUsage.textContent = data.api_data.usage;
            resWarnings.textContent = data.api_data.warnings;
            resAdverse.textContent = data.api_data.adverse_reactions;
            resInteractions.textContent = data.api_data.interactions;
            resPrecautions.textContent = data.api_data.precautions;
            resPregnancy.textContent = data.api_data.pregnancy;

            // Store raw data for "Show More"
            currentRawData = data.raw_data;

            // Save to History
            addToHistory({
                medicine: medicine,
                resultMedicine: data.medicine,
                bmi: data.bmi,
                dose: data.estimated_dose,
                timestamp: new Date().toISOString(),
                fullData: data
            });

            // Show results
            showResults();
            
            // Re-render icons inside results
            lucide.createIcons();

        } catch (error) {
            errorTextSpan.innerHTML = error.message;
            errorMessage.classList.remove('hidden');
        } finally {
            // Restore button state
            submitBtn.disabled = false;
            btnText.classList.remove('opacity-0');
            loader.classList.add('hidden');
        }
    });

    // "Show More" Toggle Logic
    showMoreBtn.addEventListener('click', () => {
        isExpanded = !isExpanded;
        
        if (isExpanded) {
            renderExpandedData();
            expandedContainer.classList.remove('hidden');
            showMoreBtnText.textContent = "Hide Intelligence Details";
            showMoreIcon.style.transform = "rotate(180deg)";
        } else {
            expandedContainer.classList.add('hidden');
            showMoreBtnText.textContent = "Show Deep Intelligence Details";
            showMoreIcon.style.transform = "rotate(0deg)";
        }
    });

    const renderExpandedData = () => {
        if (!currentRawData) return;
        
        const clinicalPane = document.getElementById('tab-clinical');
        const safetyPane = document.getElementById('tab-safety');
        const metadataPane = document.getElementById('tab-metadata');
        
        clinicalPane.innerHTML = '';
        safetyPane.innerHTML = '';
        metadataPane.innerHTML = '';
        
        const clinicalKeys = [
            'pharmacodynamics', 'clinical_pharmacology', 'pharmacokinetics', 
            'drug_interactions', 'pregnancy', 'nursing_mothers', 'pediatric_use', 
            'geriatric_use', 'mechanism_of_action', 'absorption', 'distribution', 'metabolism', 'elimination'
        ];
        
        const safetyKeys = [
            'warnings', 'precautions', 'adverse_reactions', 'contraindications', 
            'overdosage', 'abuse', 'dependence', 'teratogenic_effects', 'nonteratogenic_effects'
        ];
        
        // Fields we already showed or don't want to show at all
        const skipKeys = [
            'purpose', 'indications_and_usage', 'dosage_and_administration', 
            'openfda', 'set_id', 'id', 'version', 'effective_time', 'spl_unclassified_section'
        ];
        
        Object.entries(currentRawData).forEach(([key, value]) => {
            if (skipKeys.includes(key)) return;
            if (!Array.isArray(value) || value.length === 0) return;
            
            const fieldTitle = key.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
            const fieldValue = value[0];
            
            const detailBlock = document.createElement('div');
            detailBlock.className = 'space-y-2';
            detailBlock.innerHTML = `
                <h5 class="text-xs font-bold uppercase tracking-widest text-muted/80 flex items-center gap-2">
                    <span class="w-1.5 h-1.5 rounded-full bg-primary/40"></span>
                    ${fieldTitle}
                </h5>
                <p class="text-sm text-muted/90 leading-relaxed pl-3.5 border-l border-border/40 break-words whitespace-pre-wrap max-w-full">${fieldValue}</p>
            `;
            
            if (clinicalKeys.some(ck => key.includes(ck))) {
                clinicalPane.appendChild(detailBlock);
            } else if (safetyKeys.some(sk => key.includes(sk))) {
                safetyPane.appendChild(detailBlock);
            } else {
                metadataPane.appendChild(detailBlock);
            }
        });

        const checkEmpty = (pane, name) => {
            if (pane.innerHTML === '') {
                pane.innerHTML = `<p class="text-xs text-muted italic">No specific ${name} data available.</p>`;
            }
        };

        checkEmpty(clinicalPane, 'clinical');
        checkEmpty(safetyPane, 'safety');
        checkEmpty(metadataPane, 'additional');
    };

    // Tab Event Listeners
    document.querySelectorAll('.tab-trigger').forEach(trigger => {
        trigger.addEventListener('click', () => {
            const targetTab = trigger.getAttribute('data-tab');
            
            // UI Update
            document.querySelectorAll('.tab-trigger').forEach(t => t.classList.remove('active'));
            trigger.classList.add('active');
            
            // Pane Update
            document.querySelectorAll('.tab-pane').forEach(p => p.classList.add('hidden'));
            document.getElementById(`tab-${targetTab}`).classList.remove('hidden');
        });
    });

    // --- History Logic ---

    const toggleHistory = (show) => {
        if (show) {
            historyDrawer.classList.remove('-translate-x-full');
            drawerOverlay.classList.remove('hidden');
            setTimeout(() => {
                drawerOverlay.classList.remove('opacity-0');
            }, 10);
            renderHistory();
        } else {
            historyDrawer.classList.add('-translate-x-full');
            drawerOverlay.classList.add('opacity-0');
            setTimeout(() => {
                drawerOverlay.classList.add('hidden');
            }, 500);
        }
    };

    const renderHistory = () => {
        if (history.length === 0) {
            historyList.innerHTML = `
                <div class="text-center py-10 text-muted opacity-50">
                    <i data-lucide="search" class="h-10 w-10 mx-auto mb-3 opacity-20"></i>
                    <p class="text-xs">No recent history found</p>
                </div>
            `;
            lucide.createIcons();
            return;
        }

        historyList.innerHTML = '';
        history.forEach((item, index) => {
            const date = new Date(item.timestamp).toLocaleDateString();
            const time = new Date(item.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
            
            const historyItem = document.createElement('div');
            historyItem.className = 'group p-4 rounded-xl border border-border bg-white/5 hover:bg-white/10 transition-all cursor-pointer relative overflow-hidden';
            historyItem.innerHTML = `
                <div class="flex justify-between items-start mb-1">
                    <span class="text-[10px] font-bold uppercase tracking-widest text-primary/70">${date} • ${time}</span>
                    <button class="delete-history opacity-0 group-hover:opacity-100 p-1 hover:text-red-400 transition-all" data-index="${index}">
                        <i data-lucide="trash-2" class="h-3.5 w-3.5"></i>
                    </button>
                </div>
                <div class="font-bold text-foreground text-sm truncate pr-6">${item.resultMedicine}</div>
                <div class="text-[11px] text-muted truncate mt-1">Queried: "${item.medicine}" • Dose: ${item.dose}</div>
            `;
            
            historyItem.addEventListener('click', (e) => {
                if (e.target.closest('.delete-history')) return;
                loadHistoryItem(item);
                toggleHistory(false);
            });
            
            historyList.appendChild(historyItem);
        });
        
        // Add event listeners for delete buttons
        document.querySelectorAll('.delete-history').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                const index = parseInt(btn.getAttribute('data-index'));
                deleteHistoryItem(index);
            });
        });
        
        lucide.createIcons();
    };

    const addToHistory = (item) => {
        // Prevent duplicates (simple check by medicine name)
        history = history.filter(h => h.medicine.toLowerCase() !== item.medicine.toLowerCase());
        history.unshift(item);
        if (history.length > 20) history.pop(); // Keep last 20
        localStorage.setItem('doseiq_history', JSON.stringify(history));
    };

    const deleteHistoryItem = (index) => {
        history.splice(index, 1);
        localStorage.setItem('doseiq_history', JSON.stringify(history));
        renderHistory();
    };

    const loadHistoryItem = (item) => {
        const data = item.fullData;
        
        // Populate inputs for reference
        document.getElementById('medicine').value = item.medicine;
        
        // Populate results
        resMedicineQuery.textContent = item.medicine;
        resBmi.textContent = data.bmi;
        resMedicine.textContent = data.medicine;
        resGeneric.textContent = data.generic_name;
        resDose.textContent = data.estimated_dose;
        resPurpose.textContent = data.api_data.purpose;
        resUsage.textContent = data.api_data.usage;
        resWarnings.textContent = data.api_data.warnings;
        resAdverse.textContent = data.api_data.adverse_reactions;
        resInteractions.textContent = data.api_data.interactions;
        resPrecautions.textContent = data.api_data.precautions;
        resPregnancy.textContent = data.api_data.pregnancy;

        currentRawData = data.raw_data;
        
        // Reset expanded state to avoid showing stale data
        isExpanded = false;
        expandedContainer.classList.add('hidden');
        showMoreBtnText.textContent = "View Full FDA Data Manifest";
        showMoreIcon.style.transform = "rotate(0deg)";
        
        // Reset tabs to default (Clinical)
        document.querySelectorAll('.tab-trigger').forEach(t => t.classList.remove('active'));
        const clinicalTab = document.querySelector('[data-tab="clinical"]');
        if (clinicalTab) clinicalTab.classList.add('active');
        document.querySelectorAll('.tab-pane').forEach(p => p.classList.add('hidden'));
        const clinicalPane = document.getElementById('tab-clinical');
        if (clinicalPane) clinicalPane.classList.remove('hidden');

        showResults();
        lucide.createIcons();
        
        // Scroll to results on mobile
        if (window.innerWidth < 1280) {
            resultsCard.scrollIntoView({ behavior: 'smooth' });
        }
    };

    // Event Listeners for History
    historyToggleDesktop.addEventListener('click', () => toggleHistory(true));
    historyToggleMobile.addEventListener('click', () => toggleHistory(true));
    closeHistoryBtn.addEventListener('click', () => toggleHistory(false));
    drawerOverlay.addEventListener('click', () => toggleHistory(false));
    clearHistoryBtn.addEventListener('click', () => {
        if (confirm('Clear all search history?')) {
            history = [];
            localStorage.setItem('doseiq_history', '[]');
            renderHistory();
        }
    });

    // Print functionality
    printReportBtn.addEventListener('click', () => {
        window.print();
    });

    // --- End History Logic ---

    // Quick Command K shortcut hint interaction just for flair
    document.addEventListener('keydown', (e) => {
        if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
            e.preventDefault();
            document.getElementById('medicine').focus();
        }
    });
});

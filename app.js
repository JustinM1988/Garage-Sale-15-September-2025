// Configuration
const CONFIG = {
    CENTER: [27.876, -97.323],
    ZOOM: 13,
    MIN_ZOOM: 10,
    MAX_ZOOM: 18,
    ORGANIZATION: {
        name: "City of Portland",
        state: "Texas",
        website: "https://www.portlandtx.gov",
        contact: "justin.mcintyre@portlandtx.gov"
    }
};

// Global variables
let map;
let garageSales = [];
let currentMarker = null;
let isAddMode = false;
let currentTheme = 'light';

// Wait for everything to load
window.addEventListener('load', function() {
    console.log('Window loaded, initializing app...');
    
    // Small delay to ensure Leaflet is ready
    setTimeout(() => {
        try {
            initializeApp();
        } catch (error) {
            console.error('Error initializing app:', error);
            showStatusMessage('Error loading application. Please refresh the page.', 'error');
        }
    }, 500);
});

// Initialize the application
function initializeApp() {
    console.log('Starting app initialization...');
    
    initializeMap();
    setupEventListeners();
    loadSampleData();
    
    console.log('App initialized successfully');
    showStatusMessage('Garage Sale Manager loaded successfully!', 'success');
}

// Initialize Leaflet map
function initializeMap() {
    console.log('Initializing map...');
    
    try {
        // Check if Leaflet is available
        if (typeof L === 'undefined') {
            throw new Error('Leaflet library not loaded');
        }
        
        const mapElement = document.getElementById('map');
        if (!mapElement) {
            throw new Error('Map element not found');
        }
        
        map = L.map('map').setView(CONFIG.CENTER, CONFIG.ZOOM);
        
        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            attribution: '© OpenStreetMap contributors',
            minZoom: CONFIG.MIN_ZOOM,
            maxZoom: CONFIG.MAX_ZOOM
        }).addTo(map);
        
        // Add click handler
        map.on('click', handleMapClick);
        
        console.log('Map initialized successfully');
    } catch (error) {
        console.error('Map initialization error:', error);
        showStatusMessage('Map failed to load. Please refresh the page.', 'error');
    }
}

// Setup all event listeners
function setupEventListeners() {
    console.log('Setting up event listeners...');
    
    // Get all buttons and add listeners with error handling
    const buttons = {
        'newSaleBtn': startNewSale,
        'saveBtn': saveSale,
        'cancelBtn': cancelSale,
        'printBtn': printSales,
        'listBtn': showSalesList,
        'exportBtn': exportSales,
        'themeBtn': toggleTheme,
        'guideBtn': showHelp,
        'formCancelBtn': cancelSale,
        'formSaveBtn': saveSale
    };
    
    Object.entries(buttons).forEach(([id, handler]) => {
        const element = document.getElementById(id);
        if (element) {
            element.addEventListener('click', function(e) {
                e.preventDefault();
                e.stopPropagation();
                console.log(`Button clicked: ${id}`);
                try {
                    handler();
                } catch (error) {
                    console.error(`Error in ${id} handler:`, error);
                    showStatusMessage(`Error: ${error.message}`, 'error');
                }
            });
            console.log(`Event listener added for ${id}`);
        } else {
            console.warn(`Element not found: ${id}`);
        }
    });
    
    // Form submission
    const form = document.getElementById('garageSaleForm');
    if (form) {
        form.addEventListener('submit', function(e) {
            e.preventDefault();
            saveSale();
        });
    }
    
    // Modal close handlers
    document.querySelectorAll('.modal-close').forEach(button => {
        button.addEventListener('click', function() {
            const modalId = this.getAttribute('data-modal');
            closeModal(modalId);
        });
    });
    
    // Click outside modal to close
    document.querySelectorAll('.modal').forEach(modal => {
        modal.addEventListener('click', function(e) {
            if (e.target === this) {
                this.classList.add('hidden');
            }
        });
    });
    
    console.log('Event listeners setup complete');
}

// Load sample data
function loadSampleData() {
    console.log('Loading sample data...');
    
    garageSales = [
        {
            id: 1,
            address: "123 Main St, Portland, TX",
            description: "7:00 AM - 2:00 PM: Books, clothes, furniture, household items",
            startDate: "2024-12-15",
            endDate: null,
            lat: 27.876,
            lng: -97.323
        },
        {
            id: 2,
            address: "456 Oak Ave, Portland, TX",
            description: "8:00 AM - 3:00 PM: Tools, electronics, toys",
            startDate: "2024-12-16",
            endDate: "2024-12-17",
            lat: 27.880,
            lng: -97.320
        }
    ];
    
    // Add markers to map
    garageSales.forEach(sale => addMarkerToMap(sale));
    
    console.log('Sample data loaded');
}

// Start new sale process
function startNewSale() {
    console.log('Starting new sale...');
    
    isAddMode = true;
    
    // Show form panel
    const formPanel = document.getElementById('formPanel');
    if (formPanel) {
        formPanel.classList.add('active');
    }
    
    // Update instructions
    updateInstructions("Click anywhere on the map to place your garage sale location");
    
    // Update button states
    updateButtonStates();
    
    // Clear and setup form
    clearForm();
    
    showStatusMessage('Click on the map to set the location for your garage sale', 'info');
}

// Handle map clicks
function handleMapClick(e) {
    console.log('Map clicked:', e.latlng);
    
    if (!isAddMode) {
        console.log('Not in add mode, ignoring click');
        return;
    }
    
    const { lat, lng } = e.latlng;
    
    // Remove existing temporary marker
    if (currentMarker) {
        map.removeLayer(currentMarker);
    }
    
    // Add new marker
    currentMarker = L.marker([lat, lng]).addTo(map);
    
    // Generate sample address
    const streetNumber = Math.floor(Math.random() * 9000) + 1000;
    const streets = ['Main St', 'Oak Ave', 'Elm St', 'Park Dr', 'First St', 'Second Ave', 'Third St'];
    const street = streets[Math.floor(Math.random() * streets.length)];
    const address = `${streetNumber} ${street}, Portland, TX`;
    
    // Fill address field
    const addressField = document.getElementById('address');
    if (addressField) {
        addressField.value = address;
    }
    
    updateInstructions("Perfect! Now fill out the form details below");
    showStatusMessage('Location set! Please complete the form details', 'success');
}

// Save sale
function saveSale() {
    console.log('Saving sale...');
    
    if (!validateForm()) {
        return;
    }
    
    if (!currentMarker && isAddMode) {
        showStatusMessage('Please click on the map to set a location first', 'error');
        return;
    }
    
    const formData = getFormData();
    const newSale = {
        id: Date.now(),
        ...formData
    };
    
    // Add to array
    garageSales.push(newSale);
    
    // Add to map
    addMarkerToMap(newSale);
    
    // Exit add mode
    exitAddMode();
    
    showStatusMessage('Garage sale saved successfully!', 'success');
    console.log('Sale saved:', newSale);
}

// Validate form
function validateForm() {
    const address = document.getElementById('address')?.value?.trim();
    const description = document.getElementById('description')?.value?.trim();
    const startDate = document.getElementById('startDate')?.value;
    
    if (!address) {
        showStatusMessage('Please enter an address', 'error');
        return false;
    }
    
    if (!description) {
        showStatusMessage('Please enter a description', 'error');
        return false;
    }
    
    if (!startDate) {
        showStatusMessage('Please select a start date', 'error');
        return false;
    }
    
    return true;
}

// Get form data
function getFormData() {
    const lat = currentMarker ? currentMarker.getLatLng().lat : 27.876;
    const lng = currentMarker ? currentMarker.getLatLng().lng : -97.323;
    
    return {
        address: document.getElementById('address')?.value?.trim() || '',
        description: document.getElementById('description')?.value?.trim() || '',
        startDate: document.getElementById('startDate')?.value || '',
        endDate: document.getElementById('endDate')?.value || null,
        lat: lat,
        lng: lng
    };
}

// Add marker to map
function addMarkerToMap(sale) {
    if (!map || !sale.lat || !sale.lng) return;
    
    try {
        const marker = L.marker([sale.lat, sale.lng]).addTo(map);
        
        const popupContent = `
            <div style="max-width: 200px;">
                <h4 style="margin: 0 0 8px 0; font-size: 14px;">${sale.address}</h4>
                <p style="margin: 0 0 8px 0; font-size: 12px;">${sale.description}</p>
                <p style="margin: 0; font-size: 12px; font-weight: bold;">
                    ${formatDate(sale.startDate)}${sale.endDate ? ` - ${formatDate(sale.endDate)}` : ''}
                </p>
            </div>
        `;
        
        marker.bindPopup(popupContent);
        console.log('Marker added for:', sale.address);
    } catch (error) {
        console.error('Error adding marker:', error);
    }
}

// Cancel sale
function cancelSale() {
    console.log('Cancelling sale...');
    exitAddMode();
    showStatusMessage('Cancelled', 'info');
}

// Exit add mode
function exitAddMode() {
    isAddMode = false;
    
    if (currentMarker) {
        map.removeLayer(currentMarker);
        currentMarker = null;
    }
    
    const formPanel = document.getElementById('formPanel');
    if (formPanel) {
        formPanel.classList.remove('active');
    }
    
    updateButtonStates();
    updateInstructions('Click "New Sale" to start adding a garage sale');
}

// Update button states
function updateButtonStates() {
    const saveBtn = document.getElementById('saveBtn');
    const cancelBtn = document.getElementById('cancelBtn');
    const newSaleBtn = document.getElementById('newSaleBtn');
    
    if (isAddMode) {
        if (saveBtn) saveBtn.disabled = false;
        if (cancelBtn) cancelBtn.disabled = false;
        if (newSaleBtn) newSaleBtn.disabled = true;
    } else {
        if (saveBtn) saveBtn.disabled = true;
        if (cancelBtn) cancelBtn.disabled = true;
        if (newSaleBtn) newSaleBtn.disabled = false;
    }
}

// Update instructions
function updateInstructions(text) {
    const instructions = document.getElementById('mapInstructions');
    if (instructions) {
        instructions.textContent = text;
    }
}

// Clear form
function clearForm() {
    const form = document.getElementById('garageSaleForm');
    if (form) {
        form.reset();
    }
    
    // Set today as default start date
    const today = new Date().toISOString().split('T')[0];
    const startDate = document.getElementById('startDate');
    if (startDate) {
        startDate.value = today;
    }
}

// Print sales
function printSales() {
    console.log('Printing sales...');
    
    try {
        const printWindow = window.open('', '_blank');
        const printContent = generatePrintHTML();
        
        printWindow.document.write(printContent);
        printWindow.document.close();
        printWindow.focus();
        
        setTimeout(() => {
            printWindow.print();
        }, 500);
        
        showStatusMessage('Print dialog opened', 'success');
    } catch (error) {
        console.error('Print error:', error);
        showStatusMessage('Error opening print dialog', 'error');
    }
}

// Generate print HTML
function generatePrintHTML() {
    const today = new Date().toLocaleDateString();
    
    let salesHTML = '';
    garageSales.forEach((sale, index) => {
        salesHTML += `
            <div style="margin-bottom: 20px; padding: 15px; border: 1px solid #ccc;">
                <h3>${index + 1}. ${sale.address}</h3>
                <p><strong>Description:</strong> ${sale.description}</p>
                <p><strong>Date:</strong> ${formatDate(sale.startDate)}${sale.endDate ? ` - ${formatDate(sale.endDate)}` : ''}</p>
            </div>
        `;
    });
    
    return `
        <html>
        <head>
            <title>Garage Sales - ${CONFIG.ORGANIZATION.name}</title>
            <style>
                body { font-family: Arial, sans-serif; margin: 20px; }
                h1 { color: #333; border-bottom: 2px solid #333; padding-bottom: 10px; }
            </style>
        </head>
        <body>
            <h1>Garage Sales List</h1>
            <p><strong>${CONFIG.ORGANIZATION.name}, ${CONFIG.ORGANIZATION.state}</strong></p>
            <p>Generated: ${today}</p>
            ${salesHTML || '<p>No garage sales found.</p>'}
        </body>
        </html>
    `;
}

// Show sales list
function showSalesList() {
    console.log('Showing sales list...');
    
    const container = document.getElementById('salesList');
    if (!container) return;
    
    if (garageSales.length === 0) {
        container.innerHTML = '<p>No garage sales found. Click "New Sale" to add one.</p>';
    } else {
        let html = '';
        garageSales.forEach(sale => {
            html += `
                <div class="sales-list-item">
                    <h4>${sale.address}</h4>
                    <p>${sale.description}</p>
                    <p class="sale-date">Date: ${formatDate(sale.startDate)}${sale.endDate ? ` - ${formatDate(sale.endDate)}` : ''}</p>
                </div>
            `;
        });
        container.innerHTML = html;
    }
    
    showModal('listModal');
}

// Export sales
function exportSales() {
    console.log('Exporting sales...');
    
    if (garageSales.length === 0) {
        showStatusMessage('No data to export', 'error');
        return;
    }
    
    try {
        const data = {
            exported_date: new Date().toISOString(),
            organization: CONFIG.ORGANIZATION,
            garage_sales: garageSales
        };
        
        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        
        const link = document.createElement('a');
        link.href = url;
        link.download = `garage_sales_${new Date().toISOString().split('T')[0]}.json`;
        
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        
        URL.revokeObjectURL(url);
        
        showStatusMessage('Data exported successfully!', 'success');
    } catch (error) {
        console.error('Export error:', error);
        showStatusMessage('Error exporting data', 'error');
    }
}

// Toggle theme
function toggleTheme() {
    console.log('Toggling theme...');
    
    currentTheme = currentTheme === 'light' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-color-scheme', currentTheme);
    
    showStatusMessage(`Theme changed to ${currentTheme}`, 'info');
}

// Show help
function showHelp() {
    console.log('Showing help...');
    showModal('guideModal');
}

// Show modal
function showModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
        modal.classList.remove('hidden');
        console.log(`Modal opened: ${modalId}`);
    }
}

// Close modal
function closeModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
        modal.classList.add('hidden');
        console.log(`Modal closed: ${modalId}`);
    }
}

// Show status message
function showStatusMessage(message, type = 'info') {
    console.log(`Status: ${type} - ${message}`);
    
    const container = document.getElementById('statusContainer');
    if (!container) return;
    
    const element = document.createElement('div');
    element.className = `status-message ${type}`;
    element.textContent = message;
    
    container.appendChild(element);
    
    setTimeout(() => element.classList.add('show'), 10);
    
    setTimeout(() => {
        element.classList.remove('show');
        setTimeout(() => {
            if (element.parentNode) {
                element.parentNode.removeChild(element);
            }
        }, 300);
    }, 3000);
}

// Format date
function formatDate(dateString) {
    if (!dateString) return '';
    
    try {
        const date = new Date(dateString);
        return date.toLocaleDateString('en-US', {
            weekday: 'short',
            month: 'short',
            day: 'numeric',
            year: 'numeric'
        });
    } catch (error) {
        return dateString;
    }
}
import { LightningElement, wire, track } from 'lwc';
import { NavigationMixin } from 'lightning/navigation';
import { ShowToastEvent } from 'lightning/platformShowToastEvent';
import { refreshApex } from '@salesforce/apex';
import getProducts from '@salesforce/apex/ProductController.getProducts';
import createProduct from '@salesforce/apex/ProductController.createProduct';
import uploadProductImage from '@salesforce/apex/ProductController.uploadProductImage';

const PAGE_SIZE_DEFAULT = 8;

export default class SalesforceProductLightningWebComponent extends NavigationMixin(LightningElement) {

    // ── Raw wire result ─────────────────────────────────────────────────
    _wiredResult;
    _allProducts = [];
    error;

    // ── Search / Sort / Pagination ──────────────────────────────────────
    @track searchTerm  = '';
    @track sortField   = 'Name';
    @track sortAsc     = true;
    @track currentPage = 1;
    @track pageSize    = PAGE_SIZE_DEFAULT;

    // ── Family Filter ───────────────────────────────────────────────────
    @track selectedFamily = 'All';

    // ── Wishlist (session only — Set of product Ids) ────────────────────
    @track _wishlistIds       = new Set();
    @track showWishlistOnly   = false;

    // ── Modal state ─────────────────────────────────────────────────────
    @track isModalOpen       = false;
    @track currentStep       = 1;
    @track newProduct        = {};
    @track uploadedFileName  = '';
    @track imagePreviewUrl   = '';
    @track isSaving          = false;
    @track step1Error        = '';
    @track step2Error        = '';
    _selectedFile            = null;
    _createdProductId        = null;

    @track selectedProduct = null;      //productDetail select product
    @track showOrderSummary = false;

    // ── Wire ────────────────────────────────────────────────────────────
    @wire(getProducts)
    wiredProducts(result) {
        this._wiredResult = result;
        const { error, data } = result;
        if (data) {
            this._allProducts = data.map(p => ({
                ...p,
                recordUrl   : `/lightning/r/Product2/${p.Id}/view`,
                statusLabel : p.IsActive ? 'Active' : 'Inactive',
                statusClass : p.IsActive ? 'status-badge active' : 'status-badge inactive',
                imageUrl    : p.ImageUrl__c || p.DisplayUrl || ''
            }));
            this.error = undefined;
        } else if (error) {
            this.error = error;
            this._allProducts = [];
        }
    }

    // ── Sort / Size getters ─────────────────────────────────────────────
    get isSortName()  { return this.sortField === 'Name'; }
    get isSortPrice() { return this.sortField === 'Product_Price__c'; }
    get isSortCode()  { return this.sortField === 'ProductCode'; }
    get isSize4()     { return this.pageSize === 4; }
    get isSize8()     { return this.pageSize === 8; }
    get isSize12()    { return this.pageSize === 12; }




    get showDetailView() { return this.selectedProduct !== null && !this.showOrderSummary; } //showing detail view productDetail
    get showOrderView() { return this.selectedProduct !== null && this.showOrderSummary; }

    // ── Family Tabs ─────────────────────────────────────────────────────
    // Build dynamic tab list from actual Family values in data
    get familyTabs() {
        // Collect unique family values
        const familyMap = {};
        this._allProducts.forEach(p => {
            const fam = p.Family || 'Uncategorised';
            familyMap[fam] = (familyMap[fam] || 0) + 1;
        });

        const tabs = [
            {
                value    : 'All',
                label    : 'All',
                count    : this._allProducts.length,
                cssClass : this.selectedFamily === 'All' && !this.showWishlistOnly
                               ? 'family-tab active'
                               : 'family-tab'
            }
        ];

        Object.keys(familyMap).sort().forEach(fam => {
            tabs.push({
                value    : fam,
                label    : fam,
                count    : familyMap[fam],
                cssClass : this.selectedFamily === fam && !this.showWishlistOnly
                               ? 'family-tab active'
                               : 'family-tab'
            });
        });

        return tabs;
    }

    // Wishlist tab CSS
    get wishlistTabClass() {
        return this.showWishlistOnly ? 'family-tab wishlist-tab active' : 'family-tab wishlist-tab';
    }

    // Wishlist count
    get wishlistCount() {
        return this._wishlistIds.size;
    }

    // ── Filtered + sorted list ──────────────────────────────────────────
    get filteredProducts() {
        let list = [...this._allProducts];

        // Wishlist filter
        if (this.showWishlistOnly) {
            list = list.filter(p => this._wishlistIds.has(p.Id));
        } else {
            // Family filter
            if (this.selectedFamily !== 'All') {
                list = list.filter(p => (p.Family || 'Uncategorised') === this.selectedFamily);
            }
        }

        // Search
        const term = (this.searchTerm || '').trim().toLowerCase();
        if (term) {
            list = list.filter(p =>
                (p.Name        || '').toLowerCase().includes(term) ||
                (p.ProductCode || '').toLowerCase().includes(term) ||
                (p.Family      || '').toLowerCase().includes(term)
            );
        }

        // Sort
        const field = this.sortField;
        const dir   = this.sortAsc ? 1 : -1;
        list.sort((a, b) => {
            const av = a[field] ?? '';
            const bv = b[field] ?? '';
            if (typeof av === 'number' && typeof bv === 'number') return (av - bv) * dir;
            return String(av).localeCompare(String(bv)) * dir;
        });

        // Attach heart class per product (must be done here so it reacts to wishlist changes)
        return list.map(p => ({
            ...p,
            heartClass : this._wishlistIds.has(p.Id)
                ? 'heart-btn wishlisted'
                : 'heart-btn'
        }));
    }

    get totalFilteredCount() { return this.filteredProducts.length; }
    get totalPages()  { return Math.max(1, Math.ceil(this.totalFilteredCount / this.pageSize)); }
    get paginatedProducts() {
        const start = (this.currentPage - 1) * this.pageSize;
        return this.filteredProducts.slice(start, start + Number(this.pageSize));
    }
    get noResults()   { return this.totalFilteredCount === 0 && !this.error; }
    get isFirstPage() { return this.currentPage <= 1; }
    get isLastPage()  { return this.currentPage >= this.totalPages; }

    // ── Search / Sort handlers ──────────────────────────────────────────
    handleSearch(event)  { this.searchTerm = event.target.value; this.currentPage = 1; }
    clearSearch()        { this.searchTerm = ''; this.currentPage = 1; }
    handleSort(event)    { this.sortField  = event.target.value; this.currentPage = 1; }
    toggleSortOrder()    { this.sortAsc    = !this.sortAsc;      this.currentPage = 1; }
    handlePageSizeChange(event) { this.pageSize = Number(event.target.value); this.currentPage = 1; }
    goFirst() { this.currentPage = 1; }
    goLast()  { this.currentPage = this.totalPages; }
    goPrev()  { if (!this.isFirstPage) this.currentPage -= 1; }
    goNext()  { if (!this.isLastPage)  this.currentPage += 1; }


    handleOrderNowClick() {
        this.showOrderSummary = true;
    }

    handleBackFromOrderSummary() {
        this.showOrderSummary = false;
    }

    // ── Family tab handler ──────────────────────────────────────────────
    handleFamilyTab(event) {
        this.selectedFamily    = event.currentTarget.dataset.value;
        this.showWishlistOnly  = false;
        this.currentPage       = 1;
    }

    // ── Wishlist handlers ───────────────────────────────────────────────
    toggleWishlist(event) {
        event.preventDefault();
        event.stopPropagation();
        const id  = event.currentTarget.dataset.id;
        // Clone Set so @track detects the change
        const updated = new Set(this._wishlistIds);
        if (updated.has(id)) {
            updated.delete(id);
        } else {
            updated.add(id);
        }
        this._wishlistIds = updated;
    }

    toggleWishlistView() {
        this.showWishlistOnly = !this.showWishlistOnly;
        this.selectedFamily   = 'All';
        this.currentPage      = 1;
    }

    // ── Navigation ──────────────────────────────────────────────────────
    handleProductClick(event) {
        console.log('Product click:', event.currentTarget.dataset.id);
        
        event.preventDefault();
        const recordId = event.currentTarget.dataset.id;
        this[NavigationMixin.Navigate]({
            type       : 'standard__recordPage',
            attributes : { recordId, objectApiName: 'Product2', actionName: 'view' }
        });
    }

    // ── View button → opens detail child component ───────────────────────
    handleViewClick(event) {
        event.preventDefault();
        const productId = event.currentTarget.dataset.id;
        this.selectedProduct = this._allProducts.find(p => p.Id === productId) || null;
    }

    // ── Back button from child component ────────────────────────────────
    handleBackToList() {
        this.selectedProduct = null;
        this.showOrderSummary = false; //this also resets order summary
    }

    handleImgError(event) { 
        event.target.src = '/img/products/default_product.png';
    }

    // ── Modal open / close ──────────────────────────────────────────────
    openModal() {
        this.isModalOpen       = true;
        this.currentStep       = 1;
        this.newProduct        = { Name: '', ProductCode: '', Product_Price__c: '', Family: '', Description: '' };
        this.uploadedFileName  = '';
        this.imagePreviewUrl   = '';
        this.step1Error        = '';
        this.step2Error        = '';
        this.isSaving          = false;
        this._selectedFile     = null;
        this._createdProductId = null;
    }

    closeModal() { this.isModalOpen = false; }

    handleBackdropClick() { if (!this.isSaving) this.closeModal(); }

    stopPropagation(event) { event.stopPropagation(); }

    // ── Modal step getters ──────────────────────────────────────────────
    get isStep1() { return this.currentStep === 1; }
    get isStep2() { return this.currentStep === 2; }
    get progressBarClass()  { return this.currentStep === 1 ? 'progress-fill step-1' : 'progress-fill step-2'; }
    get step1LabelClass()   { return this.currentStep === 1 ? 'step-label active' : 'step-label done'; }
    get step2LabelClass()   { return this.currentStep === 2 ? 'step-label active' : 'step-label'; }

    // ── Form input handler ──────────────────────────────────────────────
    handleFormInput(event) {
        const field = event.target.dataset.field;
        this.newProduct = { ...this.newProduct, [field]: event.target.value };
    }

    // ── Step navigation ─────────────────────────────────────────────────
    goToStep2() {
        this.step1Error = '';
        const { Name, ProductCode, Product_Price__c } = this.newProduct;
        if (!Name || !Name.trim())              { this.step1Error = 'Product Name is required.';  return; }
        if (!ProductCode || !ProductCode.trim()) { this.step1Error = 'Product Code is required.'; return; }
        if (!Product_Price__c && Product_Price__c !== 0) { this.step1Error = 'Price is required.'; return; }
        this.currentStep = 2;
    }

    goBackToStep1() { this.currentStep = 1; this.step2Error = ''; }

    // ── File input ──────────────────────────────────────────────────────
    triggerFileInput() {
        this.template.querySelector('[data-id="fileInput"]').click();
    }

    handleFileChange(event) {
        const file = event.target.files[0];
        if (!file) return;
        if (file.size > 5 * 1024 * 1024) { this.step2Error = 'File size must be under 5MB.'; return; }
        this._selectedFile    = file;
        this.uploadedFileName = file.name;
        this.step2Error       = '';
        const reader = new FileReader();
        reader.onload = (e) => { this.imagePreviewUrl = e.target.result; };
        reader.readAsDataURL(file);
    }

    // ── Create Product ──────────────────────────────────────────────────
    async handleCreateProduct() {
        this.step2Error = '';
        if (!this._selectedFile) { this.step2Error = 'Please upload a product image.'; return; }
        this.isSaving = true;
        try {
            const productId = await createProduct({
                productData: {
                    name        : this.newProduct.Name,
                    productCode : this.newProduct.ProductCode,
                    price       : parseFloat(this.newProduct.Product_Price__c),
                    family      : this.newProduct.Family      || '',
                    description : this.newProduct.Description || ''
                }
            });
            this._createdProductId = productId;
            const base64 = await this._readFileAsBase64(this._selectedFile);
            await uploadProductImage({
                productId   : productId,
                fileName    : this._selectedFile.name,
                base64Data  : base64,
                contentType : this._selectedFile.type
            });
            this.dispatchEvent(new ShowToastEvent({
                title   : 'Product Created!',
                message : `${this.newProduct.Name} has been added to the catalog.`,
                variant : 'success'
            }));
            this.isModalOpen = false;
            await refreshApex(this._wiredResult);
        } catch (error) {
            const msg = (error && error.body && error.body.message) ? error.body.message : 'Something went wrong. Please try again.';
            this.step2Error = msg;
        } finally {
            this.isSaving = false;
        }
    }

    // ── File → base64 ───────────────────────────────────────────────────
    _readFileAsBase64(file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload  = () => resolve(reader.result.split(',')[1]);
            reader.onerror = () => reject(new Error('File read failed'));
            reader.readAsDataURL(file);
        });
    }
}



/*import { LightningElement, wire, track } from 'lwc';
import { NavigationMixin } from 'lightning/navigation';
import getProducts from '@salesforce/apex/ProductController.getProducts';

const PAGE_SIZE_DEFAULT = 8;

export default class SalesforceProductLightningWebComponent extends NavigationMixin(LightningElement) {

    _allProducts = [];
    error;

    
    @track searchTerm  = '';
    @track sortField   = 'Name';
    @track sortAsc     = true;
    @track currentPage = 1;
    @track pageSize    = PAGE_SIZE_DEFAULT;

    
    @wire(getProducts)
    wiredProducts({ error, data }) {
        if (data) {
            this._allProducts = data.map(p => ({
                ...p,
                recordUrl   : `/lightning/r/Product2/${p.Id}/view`,
                statusLabel : p.IsActive ? 'Active' : 'Inactive',
                statusClass : p.IsActive ? 'status-badge active' : 'status-badge inactive'
            }));
            this.error = undefined;
        } else if (error) {
            this.error = error;
            this._allProducts = [];
        }
    }

    get isSortName()  { return this.sortField === 'Name'; }
    get isSortPrice() { return this.sortField === 'Product_Price__c'; }
    get isSortCode()  { return this.sortField === 'ProductCode'; }

    get isSize4()  { return this.pageSize === 4; }
    get isSize8()  { return this.pageSize === 8; }
    get isSize12() { return this.pageSize === 12; }

    // ── Derived: filtered + sorted list ────────────────────────────────────
    get filteredProducts() {
        let list = [...this._allProducts];

        // Search — case-insensitive substring match across Name & ProductCode
        const term = (this.searchTerm || '').trim().toLowerCase();
        if (term) {
            list = list.filter(p =>
                (p.Name        || '').toLowerCase().includes(term) ||
                (p.ProductCode || '').toLowerCase().includes(term) ||
                (p.Family      || '').toLowerCase().includes(term)
            );
        }

        // Sort
        const field = this.sortField;
        const dir   = this.sortAsc ? 1 : -1;
        list.sort((a, b) => {
            const av = a[field] ?? '';
            const bv = b[field] ?? '';
            if (typeof av === 'number' && typeof bv === 'number') {
                return (av - bv) * dir;
            }
            return String(av).localeCompare(String(bv)) * dir;
        });

        return list;
    }

    get totalFilteredCount() {
        return this.filteredProducts.length;
    }

    get totalPages() {
        return Math.max(1, Math.ceil(this.totalFilteredCount / this.pageSize));
    }

    get paginatedProducts() {
        const start = (this.currentPage - 1) * this.pageSize;
        return this.filteredProducts.slice(start, start + Number(this.pageSize));
    }

    get noResults() {
        return this.totalFilteredCount === 0 && !this.error;
    }

    get isFirstPage() { return this.currentPage <= 1; }
    get isLastPage()  { return this.currentPage >= this.totalPages; }

    // ── Handlers ────────────────────────────────────────────────────────────
    handleSearch(event) {
        this.searchTerm  = event.target.value;
        this.currentPage = 1;
    }

    clearSearch() {
        this.searchTerm  = '';
        this.currentPage = 1;
    }

    handleSort(event) {
        this.sortField   = event.target.value;
        this.currentPage = 1;
    }

    toggleSortOrder() {
        this.sortAsc     = !this.sortAsc;
        this.currentPage = 1;
    }

    handlePageSizeChange(event) {
        this.pageSize    = Number(event.target.value);
        this.currentPage = 1;
    }

    goFirst() { this.currentPage = 1; }
    goLast()  { this.currentPage = this.totalPages; }
    goPrev()  { if (!this.isFirstPage) this.currentPage -= 1; }
    goNext()  { if (!this.isLastPage)  this.currentPage += 1; }

    // ── Navigation: click product name / View button ─────────────────────
    handleProductClick(event) {
        event.preventDefault();
        const recordId = event.currentTarget.dataset.id;
        this[NavigationMixin.Navigate]({
            type       : 'standard__recordPage',
            attributes : {
                recordId   : recordId,
                objectApiName : 'Product2',
                actionName : 'view'
            }
        });
    }

    // ── Fallback image on broken DisplayUrl ─────────────────────────────
    handleImgError(event) {
        event.target.src = 'https://via.placeholder.com/400x260?text=No+Image';
    }
}*/
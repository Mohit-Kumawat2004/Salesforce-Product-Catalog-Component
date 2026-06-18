import { LightningElement, api, track, wire } from 'lwc';
import { getRecord } from 'lightning/uiRecordApi';
import USER_ID from '@salesforce/user/Id';

const USER_FIELDS = [
    'User.Name',
    'User.Street',
    'User.City',
    'User.State',
    'User.PostalCode',
    'User.Country'
];

const DISCOUNT_PERCENT = 10;  
const FLAT_FEE         = 49;  

export default class OrderSummary extends LightningElement {
    @api product;
    @track quantity   = 1;
    @track orderPlaced = false;
    @wire(getRecord, { recordId: USER_ID, fields: USER_FIELDS })
    userRecord;
    get userName() {
        return this.userRecord?.data?.fields?.Name?.value || 'Guest User';
    }

    get userAddress() {
        const f = this.userRecord?.data?.fields;
        if (!f) return 'Address not available';
        const parts = [
            f.Street?.value,
            f.City?.value,
            f.State?.value,
            f.PostalCode?.value,
            f.Country?.value
        ].filter(Boolean);
        return parts.length ? parts.join(', ') : 'Address not available';
    }

    // ── Quantity controls 
    increaseQty() {
        this.quantity += 1;
    }

    decreaseQty() {
        if (this.quantity > 1) this.quantity -= 1;
    }

    // ── Price calculations 
    get unitPrice() {
        return Number(this.product?.Product_Price__c) || 0;
    }

    get mrpTotal() {
        return this.unitPrice * this.quantity;
    }

    get discountAmount() {
        return Math.round((this.mrpTotal * DISCOUNT_PERCENT) / 100);
    }

    get fees() {
        return FLAT_FEE;
    }

    get finalTotal() {
        return this.mrpTotal - this.discountAmount + this.fees;
    }

    get savingsMessage() {
        return `You save ₹${this.discountAmount} on this order`;
    }

    // ── Navigation ───────────────────────────────────────────────────────
    handleBackToProduct() {
        this.dispatchEvent(new CustomEvent('backtoproduct'));
    }

    handleBackToList() {
        this.dispatchEvent(new CustomEvent('backtolist'));
    }

    handleContinue() {
        this.orderPlaced = true;
    }

    get showSummary() {
        return !this.orderPlaced;
    }
}

/**/
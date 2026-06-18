import { LightningElement, api, track } from 'lwc';
import { ShowToastEvent } from 'lightning/platformShowToastEvent';

export default class ProductDetailView extends LightningElement {
    @api product;
    @track showOrderSummary = false;

    handleBack() {
        this.dispatchEvent(new CustomEvent('backtolist'));
    }

    handleAddToCart() {
        this.dispatchEvent(new ShowToastEvent({
            title   : 'Added to Cart',
            message : `${this.product.Name} has been added to your cart.`,
            variant : 'success'
        }));
    }

    handleOrderNow() {

        this.showOrderSummary = true;
        // this.dispatchEvent(new ShowToastEvent({
        //     title   : 'Order Placed',
        //     message : `Your order for ${this.product.Name} has been initiated.`,
        //     variant : 'success'
        // }));
    }

    handleBackFromOrderSummary() {
        this.showOrderSummary = false;
    }

    handleImgError(event) {
        event.target.src = '/img/products/default_product.png';
    }
}
public with sharing class ProductController {
    @AuraEnabled(cacheable=true)
    public static List<Product2> getProducts() {
        try {
            return ProductHelper.getProducts();

        } catch (Exception ex) {
            throw new AuraHandledException(
                'Error fetching products: ' + ex.getMessage()
            );
        }
    }

    @AuraEnabled
    public static Id createProduct(ProductWrapper productData) {
        try {
            if (productData == null) {
                throw new IllegalArgumentException('Product data is missing. Please fill in all required fields.');
            }

            if (String.isBlank(productData.name)) {
                throw new IllegalArgumentException('Product name is required');
            }

            if (String.isBlank(productData.productCode)) {
                throw new IllegalArgumentException('Product code is required');
            }

            if (productData.price == null || productData.price <= 0) {
                throw new IllegalArgumentException('Product price must be greater than 0');
            }

            return ProductHelper.createProduct(productData);

        } catch (Exception ex) {
            throw new AuraHandledException(
                'Error creating product: ' + ex.getMessage()
            );
        }
    }

    @AuraEnabled
    public static void uploadProductImage(
        Id productId,
        String fileName,
        String base64Data,
        String contentType
    ) {
        try {

            ProductHelper.uploadProductImage(
                productId,
                fileName,
                base64Data
            );

        } catch (Exception ex) {
            throw new AuraHandledException(
                'Error uploading product image: ' + ex.getMessage()
            );
        }
    }
}
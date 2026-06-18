public with sharing class ProductHelper {

    public static List<Product2> getProducts() {
        return [
            SELECT Id,
                   Name,
                   ProductCode,
                   DisplayUrl,
                   Product_Price__c,
                   Family,
                   IsActive,
                   Description
            FROM Product2
            ORDER BY CreatedDate DESC
        ];
    }

    public static Id createProduct(ProductWrapper productData) {

        Product2 newProduct = new Product2(
            Name = productData.name,
            ProductCode = productData.productCode,
            Product_Price__c = productData.price,
            Family = productData.family,
            Description = productData.description,
            IsActive = true
        );

        insert newProduct;

        return newProduct.Id;
    }


    public static void uploadProductImage(
    Id productId,
    String fileName,
    String base64Data
) {

    CloudinaryService.UploadResult result =
        CloudinaryService.uploadImage(
            fileName,
            base64Data
        );

    update new Product2(
        Id = productId,
        DisplayUrl = result.secureUrl,
        Cloudinary_Public_Id__c = result.publicId
    );
}
    /*public static void uploadProductImage(
        Id productId,
        String fileName,
        String base64Data
    ) {

        ContentVersion cv = new ContentVersion();
        cv.Title = fileName;
        cv.PathOnClient = fileName;
        cv.VersionData = EncodingUtil.base64Decode(base64Data);

        insert cv;

        cv = [
            SELECT Id, ContentDocumentId
            FROM ContentVersion
            WHERE Id = :cv.Id
            LIMIT 1
        ];

        ContentDocumentLink cdl = new ContentDocumentLink(
            ContentDocumentId = cv.ContentDocumentId,
            LinkedEntityId = productId,
            ShareType = 'V',
            Visibility = 'AllUsers'
        );

        insert cdl;

        ContentVersion latestVersion = [
            SELECT Id
            FROM ContentVersion
            WHERE ContentDocumentId = :cv.ContentDocumentId
            AND IsLatest = true
            LIMIT 1
        ];

        String imageUrl =
            '/sfc/servlet.shepherd/version/download/' +
            latestVersion.Id;

        update new Product2(
            Id = productId,
            DisplayUrl = imageUrl
        );
    }*/
}
public class ProductWrapper {

    // @AuraEnabled
    // public String name;

    // @AuraEnabled
    // public String productCode;

    // @AuraEnabled
    // public Decimal price;

    // @AuraEnabled
    // public String family;

    // @AuraEnabled
    // public String description;

    @AuraEnabled public String name { get; set; }
    @AuraEnabled public String productCode { get; set; }
    @AuraEnabled public Decimal price { get; set; }
    @AuraEnabled public String family { get; set; }
    @AuraEnabled public String description { get; set; }

    public ProductWrapper() {
    }

    public ProductWrapper(String name, String productCode, Decimal price, String family, String description) {
        this.name = name;
        this.productCode = productCode;
        this.price = price;
        this.family = family;
        this.description = description;
    }
}
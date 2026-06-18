public with sharing class CloudinaryService {

    private static final String CLOUD_NAME = Cloudinary_Metadata__mdt.getInstance('basic_auth').Cloud_Name__c;
    private static final String API_KEY    = Cloudinary_Metadata__mdt.getInstance('basic_auth').Api_key__c;
    private static final String API_SECRET = Cloudinary_Metadata__mdt.getInstance('basic_auth').Api_secret__c;

    public class UploadResult {
        public String secureUrl;
        public String publicId;
    }

    public static UploadResult uploadImage(
        String fileName,
        String base64Data
    ) {

        // 1. Detect mime type (safe default jpeg)
        String mimeType = 'image/jpeg';

        String ext = '';
        if (fileName != null && fileName.contains('.')) {
            ext = fileName.substringAfterLast('.').toLowerCase();
        }

        if (ext == 'png') mimeType = 'image/png';
        else if (ext == 'gif') mimeType = 'image/gif';
        else if (ext == 'webp') mimeType = 'image/webp';

        // 2. Build data URI
        String dataUri =
            'data:' + mimeType + ';base64,' + base64Data;

        // 3. Generate safe public_id (VERY IMPORTANT)
        String publicId =
            'products/product_' +
            Datetime.now().getTime();

        // 4. Create signature (IMPORTANT for signed upload)
        String timestamp = String.valueOf(DateTime.now().getTime());

        String signatureBase =
            'public_id=' + publicId +
            '&timestamp=' + timestamp +
            API_SECRET;

        Blob signatureBlob =
            Crypto.generateDigest(
                'SHA-1',
                Blob.valueOf(signatureBase)
            );

        String signature =
            EncodingUtil.convertToHex(signatureBlob);

        // 5. Build request
        HttpRequest req = new HttpRequest();
        req.setMethod('POST');

        req.setEndpoint(
            'https://api.cloudinary.com/v1_1/' +
            CLOUD_NAME +
            '/image/upload'
        );

        req.setHeader(
            'Content-Type',
            'application/x-www-form-urlencoded'
        );

        String body =
            'file=' + EncodingUtil.urlEncode(dataUri, 'UTF-8') +
            '&api_key=' + API_KEY +
            '&timestamp=' + timestamp +
            '&signature=' + signature +
            '&public_id=' + EncodingUtil.urlEncode(publicId, 'UTF-8');

        req.setBody(body);

        Http http = new Http();
        HttpResponse res = http.send(req);

        System.debug('Cloudinary Status => ' + res.getStatusCode());
        System.debug('Cloudinary Response => ' + res.getBody());

        if (res.getStatusCode() != 200) {
            throw new AuraHandledException(
                'Cloudinary upload failed: ' + res.getBody()
            );
        }

        Map<String, Object> resp =
            (Map<String, Object>) JSON.deserializeUntyped(res.getBody());

        UploadResult result = new UploadResult();
        result.secureUrl = (String) resp.get('secure_url');
        result.publicId  = (String) resp.get('public_id');

        return result;
    }
}
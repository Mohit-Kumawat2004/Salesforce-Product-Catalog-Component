public class SecurityTest {

    public static void runAsUserA() {
        
        System.debug('=== User A (John) Testing Sample Second Object ===');

        String soql = 'SELECT Name, Age__c FROM Sample_Second__c LIMIT 5';

        //WITH USER_MODE (Best & Recommended) 
        try {
            List<SObject> records = Database.query(soql, AccessLevel.USER_MODE);
            System.debug('1. USER_MODE Result     : SUCCESS - Records = ' + records.size());
        } catch (Exception e) {
            System.debug('1. USER_MODE Result     : BLOCKED (Expected) - ' + e.getMessage());
        }

        //WITH SECURITY_ENFORCED
        try {
            List<SObject> records = Database.query(soql + ' WITH SECURITY_ENFORCED');
            System.debug('2. SECURITY_ENFORCED    : SUCCESS - Records = ' + records.size());
        } catch (Exception e) {
            System.debug('2. SECURITY_ENFORCED    : BLOCKED - ' + e.getMessage());
        }

        //NORMAL Query
        try {
            List<SObject> records = Database.query(soql);
            System.debug('3. NORMAL Query         : SUCCESS - Records = ' + records.size() + ' (Permission Bypassed)');
        } catch (Exception e) {
            System.debug('3. NORMAL Query         : ERROR - ' + e.getMessage());
        }
    }
}
/*
public class SecurityTest {

    public static void runAsUserB() {
        
        System.debug('=== User B (Mary Kanna) Testing Sample First Object ===');

        String soql = 'SELECT Id, Phone_Number__c, Email__c FROM Sample_First__c LIMIT 5';

        // 1. USER_MODE
        try {
            List<SObject> records = Database.query(soql, AccessLevel.USER_MODE);
            System.debug('1. USER_MODE Result     : SUCCESS - Records = ' + records.size());
        } catch (Exception e) {
            System.debug('1. USER_MODE Result     : BLOCKED - ' + e.getMessage());
        }

        // 2. SECURITY_ENFORCED
        try {
            List<SObject> records = Database.query(soql + ' WITH SECURITY_ENFORCED');
            System.debug('2. SECURITY_ENFORCED    : SUCCESS - Records = ' + records.size());
        } catch (Exception e) {
            System.debug('2. SECURITY_ENFORCED    : BLOCKED - ' + e.getMessage());
        }

        // 3. NORMAL
        try {
            List<SObject> records = Database.query(soql);
            System.debug('3. NORMAL Query         : SUCCESS - Records = ' + records.size());
        } catch (Exception e) {
            System.debug('3. NORMAL Query         : ERROR - ' + e.getMessage());
        }
    }
}

/*@IsTest
private class SecurityTestClass {

    @IsTest
    static void testMarySecurity() {
        
        User mary = [SELECT Id FROM User WHERE Username = 'mary.kanna@3434marytac.com' LIMIT 1];  // Change email if needed
        
        System.runAs(mary) {
            SecurityTest.runAsUserB();
        }
    }
}*/
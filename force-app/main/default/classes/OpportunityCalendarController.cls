public with sharing class OpportunityCalendarController {

    @AuraEnabled
    public static void createOpportunities(List<String> selectedDates) {

        if (selectedDates == null || selectedDates.isEmpty()) {
            throw new AuraHandledException('Please select at least one date.');
        }

        List<Opportunity> oppList = new List<Opportunity>();

        for (String dateStr : selectedDates) {

            try {

                List<String> parts = dateStr.split('-');

                if (parts.size() != 3) {
                    continue;
                }

                Integer yearNum = Integer.valueOf(parts[0]);
                Integer monthNum = Integer.valueOf(parts[1]);
                Integer dayNum = Integer.valueOf(parts[2]);

                // Validates date and throws exception if invalid
                Date closeDate = Date.newInstance(
                    yearNum,
                    monthNum,
                    dayNum
                );

                oppList.add(
                    new Opportunity(
                        Name = 'Opportunity - ' + closeDate.format(),
                        StageName = 'Prospecting',
                        CloseDate = closeDate
                    )
                );

            } catch (Exception e) {
                System.debug('Skipping invalid date: ' + dateStr);
            }
        }

        if (oppList.isEmpty()) {
            throw new AuraHandledException(
                'No valid dates were selected.'
            );
        }

        insert oppList;
    }
}
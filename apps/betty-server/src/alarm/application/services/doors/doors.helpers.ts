export class DoorsServiceHelpers {  
    private static lastEvents = new Map<string, Date>();

    static hasPassedTimeSinceLastEvent(eventType: string, timeInMiliseconds: number): boolean {      
        let hasPassedTime = false;
        const lastEvent = this.lastEvents.get(eventType);

        if(!lastEvent || Date.now() - lastEvent.getTime() > timeInMiliseconds) {
            this.lastEvents.set(eventType, new Date());
            hasPassedTime = true;   
        }
        
        return hasPassedTime;
    }
  }
  
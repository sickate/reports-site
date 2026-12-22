#import <Foundation/Foundation.h>
#include <unistd.h>
#import <ServiceManagement/ServiceManagement.h>

int main(int argc, const char *argv[]) {
    @autoreleasepool {
        SMAppService *service = [SMAppService agentServiceWithPlistName:@"net.instap.reports-ai-tracker.plist"];
        NSError *error = nil;
        if (argc != 2) return 2;
        if (!strcmp(argv[1], "refresh")) {
            return execl("/bin/bash", "bash", "./daily.sh", (char *)NULL);
        }
        if (!strcmp(argv[1], "unregister")) {
            if ([service unregisterAndReturnError:&error]) return 0;
        } else if (!strcmp(argv[1], "register") && service.status != SMAppServiceStatusEnabled && service.status != SMAppServiceStatusRequiresApproval) {
            [service registerAndReturnError:&error];
        }
        if (error) NSLog(@"%@", error);
        NSLog(@"Tracker service status %ld (1 enabled, 2 requires approval)", (long)service.status);
        return (error || service.status != SMAppServiceStatusEnabled) ? 1 : 0;
    }
}

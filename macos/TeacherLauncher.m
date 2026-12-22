#import <Cocoa/Cocoa.h>

static NSString *const boardAddress = @"http://127.0.0.1:4193/#board";

@interface TeacherLauncher : NSObject <NSApplicationDelegate>
@property(strong) NSTask *server;
@property(strong) NSPipe *output;
@property BOOL ready;
@property BOOL quitting;
@end

@implementation TeacherLauncher
- (void)openBoard:(id)sender {
    if (self.ready) {
        [[NSWorkspace sharedWorkspace] openURL:[NSURL URLWithString:boardAddress]];
    }
}
- (void)fail:(NSString *)message {
    if (self.quitting) return;
    NSAlert *alert = [NSAlert new];
    alert.messageText = @"OmniBoard could not start";
    alert.informativeText = message;
    [NSApp activateIgnoringOtherApps:YES];
    [alert runModal];
    [NSApp terminate:nil];
}
- (void)applicationDidFinishLaunching:(NSNotification *)notification {
    NSMenu *menu = [NSMenu new];
    NSMenuItem *appItem = [NSMenuItem new];
    [menu addItem:appItem];
    appItem.submenu = [NSMenu new];
    NSMenuItem *open = [appItem.submenu addItemWithTitle:@"Open teaching board" action:@selector(openBoard:) keyEquivalent:@"o"];
    open.target = self;
    [appItem.submenu addItemWithTitle:@"Quit OmniBoard Teacher" action:@selector(terminate:) keyEquivalent:@"q"];
    NSApp.mainMenu = menu;

    NSURL *resources = NSBundle.mainBundle.resourceURL;
    NSFileManager *files = NSFileManager.defaultManager;
    NSURL *support = [files URLsForDirectory:NSApplicationSupportDirectory inDomains:NSUserDomainMask].firstObject;
    NSURL *data = [support URLByAppendingPathComponent:@"OmniBoard Teacher/Data" isDirectory:YES];
    NSError *error = nil;
    if (![files createDirectoryAtURL:data withIntermediateDirectories:YES attributes:nil error:&error]) {
        [self fail:error.localizedDescription];
        return;
    }
    self.server = [NSTask new];
    self.server.executableURL = [resources URLByAppendingPathComponent:@"runtime/node"];
    self.server.currentDirectoryURL = resources;
    self.server.arguments = @[@"server/main.js"];
    NSMutableDictionary *env = [NSProcessInfo.processInfo.environment mutableCopy];
    [env addEntriesFromDictionary:@{@"HOST":@"127.0.0.1", @"PORT":@"4193", @"APP_ORIGIN":@"http://127.0.0.1:4193", @"DATA_DIR":data.path, @"OMNI_DESKTOP":@"1"}];
    self.server.environment = env;
    self.output = [NSPipe pipe];
    self.server.standardOutput = self.output;
    __weak TeacherLauncher *owner = self;
    self.server.terminationHandler = ^(NSTask *task) {
        dispatch_async(dispatch_get_main_queue(), ^{
            owner.ready = NO;
            [owner fail:@"Close any other OmniBoard Teacher instance using port 4193, then reopen the app."];
        });
    };
    if (![self.server launchAndReturnError:&error]) {
        [self fail:error.localizedDescription];
        return;
    }
    dispatch_async(dispatch_get_global_queue(QOS_CLASS_USER_INITIATED, 0), ^{
        NSMutableData *line = [NSMutableData data];
        while (line.length < 4096) {
            NSData *chunk = self.output.fileHandleForReading.availableData;
            if (!chunk.length) return;
            [line appendData:chunk];
            NSString *message = [[NSString alloc] initWithData:line encoding:NSUTF8StringEncoding];
            if ([message containsString:@"OmniBoard listening on http://127.0.0.1:4193\n"]) {
                dispatch_async(dispatch_get_main_queue(), ^{
                    self.ready = YES;
                    [self openBoard:nil];
                });
                return;
            }
        }
    });
}
- (BOOL)applicationShouldHandleReopen:(NSApplication *)app hasVisibleWindows:(BOOL)visible {
    [self openBoard:nil];
    return YES;
}
- (void)applicationWillTerminate:(NSNotification *)notification {
    self.quitting = YES;
    if (self.server.running) [self.server terminate];
}
@end

int main(void) {
    @autoreleasepool {
        NSApplication *app = NSApplication.sharedApplication;
        TeacherLauncher *delegate = [TeacherLauncher new];
        app.delegate = delegate;
        [app setActivationPolicy:NSApplicationActivationPolicyRegular];
        [app run];
    }
    return 0;
}

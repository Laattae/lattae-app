/** Only emits an embedded-player impression. YouTube play/watch metrics are deliberately not inferred. */
export function createYoutubeControl(player, impression, claim) {
    let visibility = { active: false, visibleRatio: 0, foreground: false };
    let isReady = false, destroyed = false, attempted = false, seen = false, autoplayBlocked = false;
    const eligible = () => isReady && !destroyed && visibility.active && visibility.foreground && visibility.visibleRatio > .5;
    function sync() {
        if (!isReady || destroyed)
            return;
        if (!eligible()) {
            attempted = false;
            player.pauseVideo();
            return;
        }
        if (!seen) {
            seen = true;
            impression();
        }
        if (!attempted && !autoplayBlocked) {
            attempted = true;
            claim();
            player.mute();
            player.playVideo();
        }
    }
    return {
        ready() { if (destroyed)
            return; isReady = true; sync(); },
        update(next) {
            if (destroyed)
                return;
            if (!next.active && visibility.active) {
                seen = false;
                autoplayBlocked = false;
            }
            visibility = next;
            sync();
        },
        state(state) {
            if (!isReady || destroyed || state !== 1)
                return;
            if (!eligible()) {
                player.pauseVideo();
                return;
            }
            claim();
        },
        blocked() { autoplayBlocked = true; },
        destroy() { if (destroyed)
            return; if (isReady)
            player.pauseVideo(); destroyed = true; },
    };
}

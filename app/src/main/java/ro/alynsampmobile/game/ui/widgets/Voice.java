package ro.alynsampmobile.game.ui.widgets;

import android.animation.AnimatorSet;
import android.animation.ObjectAnimator;
import android.animation.PropertyValuesHolder;
import android.animation.ValueAnimator;
import android.app.Activity;
import android.view.HapticFeedbackConstants;
import android.view.View;
import android.view.animation.DecelerateInterpolator;
import android.view.animation.OvershootInterpolator;
import android.widget.FrameLayout;
import android.widget.ImageView;
import android.widget.TextView;

import androidx.constraintlayout.widget.ConstraintLayout;

import com.joom.paranoid.Obfuscate;

import ro.alynsampmobile.launcher.R;

@Obfuscate
public class Voice {
    private static final int COLOR_ICON_IDLE = 0xFFE2E8F0;
    private static final int COLOR_ICON_ACTIVE = 0xFF22D3EE;
    private static final int COLOR_TEXT_IDLE = 0xFFE2E8F0;
    private static final int COLOR_TEXT_ACTIVE = 0xFF22D3EE;

    private final ConstraintLayout voice_layout;
    private final FrameLayout voice_button;
    private final FrameLayout voice_mic_ring;
    private final ImageView voice_icon;
    private final View voice_pulse_ring;
    private final View voice_accent;
    private final View voice_dot;
    private final TextView voice_status;
    private final TextView voice_hint;

    private AnimatorSet activePulseAnim;
    private ObjectAnimator dotPulseAnim;

    public interface Listener {
        void _voicePressed();
    }

    private final Listener listener;
    private boolean voice_pressed = false;

    public Voice(Activity activity, Listener listener) {
        this.listener = listener;

        voice_layout = (ConstraintLayout) activity.getLayoutInflater().inflate(R.layout.activity_game_voice, null);
        activity.addContentView(voice_layout, new ConstraintLayout.LayoutParams(-1, -1));

        voice_button = voice_layout.findViewById(R.id.voice_button);
        voice_mic_ring = voice_layout.findViewById(R.id.voice_mic_ring);
        voice_icon = voice_layout.findViewById(R.id.voice_icon);
        voice_pulse_ring = voice_layout.findViewById(R.id.voice_pulse_ring);
        voice_accent = voice_layout.findViewById(R.id.voice_accent);
        voice_dot = voice_layout.findViewById(R.id.voice_dot);
        voice_status = voice_layout.findViewById(R.id.voice_status);
        voice_hint = voice_layout.findViewById(R.id.voice_hint);

        voice_button.setOnClickListener(view -> {
            view.performHapticFeedback(HapticFeedbackConstants.KEYBOARD_TAP);
            this.listener._voicePressed();
            voice_pressed = !voice_pressed;
            playTapBounce();
            applyActiveState(voice_pressed);
        });

        applyActiveState(false);
        show(false);
    }

    private void playTapBounce() {
        voice_button.animate().cancel();
        voice_button.setScaleX(0.92f);
        voice_button.setScaleY(0.92f);
        voice_button.animate()
                .scaleX(1f)
                .scaleY(1f)
                .setDuration(180L)
                .setInterpolator(new OvershootInterpolator(1.8f))
                .start();
    }

    private void applyActiveState(boolean active) {
        if (active) {
            voice_button.setBackgroundResource(R.drawable.bg_voice_card_active);
            voice_mic_ring.setBackgroundResource(R.drawable.bg_voice_mic_active);
            voice_icon.setColorFilter(COLOR_ICON_ACTIVE);
            voice_status.setText("AKTIF");
            voice_status.setTextColor(COLOR_TEXT_ACTIVE);
            voice_hint.setText("Mic Menyala");
            voice_accent.setAlpha(1f);
            startActiveEffect();
        } else {
            stopActiveEffect();
            voice_button.setBackgroundResource(R.drawable.bg_voice_card_idle);
            voice_mic_ring.setBackgroundResource(R.drawable.bg_voice_mic_idle);
            voice_icon.setColorFilter(COLOR_ICON_IDLE);
            voice_status.setText("NORMAL");
            voice_status.setTextColor(COLOR_TEXT_IDLE);
            voice_hint.setText("Tekan Mic");
            voice_accent.setAlpha(0.55f);
            voice_dot.setAlpha(0.45f);
        }
    }

    private void startActiveEffect() {
        stopActiveEffect();

        voice_pulse_ring.setVisibility(View.VISIBLE);
        voice_pulse_ring.setScaleX(1f);
        voice_pulse_ring.setScaleY(1f);
        voice_pulse_ring.setAlpha(0.8f);

        ObjectAnimator ringWave = ObjectAnimator.ofPropertyValuesHolder(
                voice_pulse_ring,
                PropertyValuesHolder.ofFloat(View.SCALE_X, 1f, 1.48f),
                PropertyValuesHolder.ofFloat(View.SCALE_Y, 1f, 1.48f),
                PropertyValuesHolder.ofFloat(View.ALPHA, 0.8f, 0f)
        );
        ringWave.setDuration(1100L);
        ringWave.setRepeatCount(ValueAnimator.INFINITE);
        ringWave.setInterpolator(new DecelerateInterpolator());

        ObjectAnimator micPulse = ObjectAnimator.ofPropertyValuesHolder(
                voice_mic_ring,
                PropertyValuesHolder.ofFloat(View.SCALE_X, 1f, 1.07f, 1f),
                PropertyValuesHolder.ofFloat(View.SCALE_Y, 1f, 1.07f, 1f)
        );
        micPulse.setDuration(1100L);
        micPulse.setRepeatCount(ValueAnimator.INFINITE);

        activePulseAnim = new AnimatorSet();
        activePulseAnim.playTogether(ringWave, micPulse);
        activePulseAnim.start();

        dotPulseAnim = ObjectAnimator.ofFloat(voice_dot, View.ALPHA, 1f, 0.3f);
        dotPulseAnim.setDuration(600L);
        dotPulseAnim.setRepeatMode(ValueAnimator.REVERSE);
        dotPulseAnim.setRepeatCount(ValueAnimator.INFINITE);
        dotPulseAnim.start();
    }

    private void stopActiveEffect() {
        if (activePulseAnim != null) {
            activePulseAnim.cancel();
            activePulseAnim = null;
        }
        if (dotPulseAnim != null) {
            dotPulseAnim.cancel();
            dotPulseAnim = null;
        }
        voice_pulse_ring.setVisibility(View.INVISIBLE);
        voice_pulse_ring.setScaleX(1f);
        voice_pulse_ring.setScaleY(1f);
        voice_pulse_ring.setAlpha(0f);
        voice_mic_ring.setScaleX(1f);
        voice_mic_ring.setScaleY(1f);
    }

    public boolean isVisible() {
        return voice_layout.getVisibility() == View.VISIBLE;
    }

    public void show(boolean z) {
        voice_layout.setVisibility(z ? View.VISIBLE : View.GONE);

        if (!z) {
            voice_pressed = false;
            applyActiveState(false);
        }
    }
}

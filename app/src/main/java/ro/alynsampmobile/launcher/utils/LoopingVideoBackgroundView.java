package ro.alynsampmobile.launcher.utils;

import android.content.Context;
import android.content.res.AssetFileDescriptor;
import android.graphics.Matrix;
import android.graphics.SurfaceTexture;
import android.media.MediaPlayer;
import android.util.AttributeSet;
import android.view.Surface;
import android.view.TextureView;

import androidx.annotation.NonNull;
import androidx.annotation.Nullable;

import ro.alynsampmobile.launcher.R;

public class LoopingVideoBackgroundView extends TextureView implements TextureView.SurfaceTextureListener {
    private MediaPlayer mediaPlayer;
    private Surface surface;
    private int videoWidth = 0;
    private int videoHeight = 0;
    private boolean isPrepared = false;
    private boolean pausedByLifecycle = false;

    public LoopingVideoBackgroundView(@NonNull Context context) {
        super(context);
        init();
    }

    public LoopingVideoBackgroundView(@NonNull Context context, @Nullable AttributeSet attrs) {
        super(context, attrs);
        init();
    }

    public LoopingVideoBackgroundView(@NonNull Context context, @Nullable AttributeSet attrs, int defStyleAttr) {
        super(context, attrs, defStyleAttr);
        init();
    }

    private void init() {
        setSurfaceTextureListener(this);
        setOpaque(false);
    }

    private void applyCenterCrop() {
        if (videoWidth <= 0 || videoHeight <= 0) return;
        float viewW = getWidth();
        float viewH = getHeight();
        if (viewW <= 0 || viewH <= 0) return;

        float scaleX = viewW / videoWidth;
        float scaleY = viewH / videoHeight;
        float scale = Math.max(scaleX, scaleY);

        float scaledW = videoWidth * scale;
        float scaledH = videoHeight * scale;
        float dx = (viewW - scaledW) / 2f;
        float dy = (viewH - scaledH) / 2f;

        Matrix matrix = new Matrix();
        matrix.setScale(scaledW / viewW, scaledH / viewH);
        matrix.postTranslate(dx, dy);
        setTransform(matrix);
    }

    @Override
    protected void onSizeChanged(int w, int h, int oldw, int oldh) {
        super.onSizeChanged(w, h, oldw, oldh);
        applyCenterCrop();
    }

    @Override
    public void onSurfaceTextureAvailable(@NonNull SurfaceTexture surfaceTexture, int width, int height) {
        releasePlayer();
        surface = new Surface(surfaceTexture);
        try (AssetFileDescriptor afd = getResources().openRawResourceFd(R.raw.bg_launcher)) {
            if (afd == null) return;
            mediaPlayer = new MediaPlayer();
            mediaPlayer.setDataSource(afd.getFileDescriptor(), afd.getStartOffset(), afd.getLength());
            mediaPlayer.setSurface(surface);
            mediaPlayer.setLooping(true);
            mediaPlayer.setVolume(1.0f, 1.0f);
            mediaPlayer.setOnVideoSizeChangedListener((mp, w, h) -> {
                videoWidth = w;
                videoHeight = h;
                applyCenterCrop();
            });
            mediaPlayer.setOnPreparedListener(mp -> {
                isPrepared = true;
                videoWidth = mp.getVideoWidth();
                videoHeight = mp.getVideoHeight();
                applyCenterCrop();
                if (!pausedByLifecycle) {
                    mp.start();
                }
            });
            mediaPlayer.setOnErrorListener((mp, what, extra) -> {
                releasePlayer();
                return true;
            });
            mediaPlayer.prepareAsync();
        } catch (Exception e) {
            releasePlayer();
        }
    }

    @Override
    public void onSurfaceTextureSizeChanged(@NonNull SurfaceTexture surfaceTexture, int width, int height) {
        applyCenterCrop();
    }

    @Override
    public boolean onSurfaceTextureDestroyed(@NonNull SurfaceTexture surfaceTexture) {
        releasePlayer();
        return true;
    }

    @Override
    public void onSurfaceTextureUpdated(@NonNull SurfaceTexture surfaceTexture) {
    }

    @Override
    protected void onVisibilityChanged(@NonNull android.view.View changedView, int visibility) {
        super.onVisibilityChanged(changedView, visibility);
        if (visibility != android.view.View.VISIBLE) {
            pausePlayback();
        }
    }

    @Override
    protected void onWindowVisibilityChanged(int visibility) {
        super.onWindowVisibilityChanged(visibility);
        if (visibility != android.view.View.VISIBLE) {
            pausePlayback();
        }
    }

    public void pausePlayback() {
        pausedByLifecycle = true;
        if (mediaPlayer != null && isPrepared) {
            try {
                if (mediaPlayer.isPlaying()) mediaPlayer.pause();
            } catch (Exception ignored) {
            }
        }
    }

    public void resumePlayback() {
        pausedByLifecycle = false;
        if (mediaPlayer != null && isPrepared) {
            try {
                if (!mediaPlayer.isPlaying()) mediaPlayer.start();
            } catch (Exception ignored) {
            }
        }
    }

    private void releasePlayer() {
        isPrepared = false;
        if (mediaPlayer != null) {
            try {
                if (mediaPlayer.isPlaying()) mediaPlayer.stop();
            } catch (Exception ignored) {
            }
            try {
                mediaPlayer.release();
            } catch (Exception ignored) {
            }
            mediaPlayer = null;
        }
        if (surface != null) {
            try {
                surface.release();
            } catch (Exception ignored) {
            }
            surface = null;
        }
    }
}

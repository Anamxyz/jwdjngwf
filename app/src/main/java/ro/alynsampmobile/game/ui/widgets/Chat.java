package ro.alynsampmobile.game.ui.widgets;

import android.app.Activity;
import android.content.Context;
import android.content.SharedPreferences;
import android.graphics.Color;
import android.graphics.drawable.GradientDrawable;
import android.text.SpannableString;
import android.view.LayoutInflater;
import android.view.View;
import android.view.ViewGroup;
import android.widget.LinearLayout;
import android.widget.RelativeLayout;
import android.widget.TextView;

import androidx.annotation.NonNull;
import androidx.recyclerview.widget.LinearLayoutManager;
import androidx.recyclerview.widget.RecyclerView;

import com.joom.paranoid.Obfuscate;

import java.text.SimpleDateFormat;
import java.util.ArrayList;
import java.util.Date;
import java.util.List;
import java.util.Locale;

import ro.alynsampmobile.game.Utils;
import ro.alynsampmobile.launcher.R;

@Obfuscate
public class Chat {
    public static final int STYLE_CARD = 0;
    public static final int STYLE_PLAIN = 1;

    private static final String PREFS_NAME = "samp_chat_prefs";
    private static final String KEY_CHAT_STYLE = "chat_style";

    private static final int COLOR_BLUE = 0xFF3B82F6;
    private static final int COLOR_YELLOW = 0xFFEAB308;
    private static final int COLOR_ORANGE = 0xFFF59E0B;
    private static final int COLOR_GREEN = 0xFF22C55E;
    private static final int COLOR_CYAN = 0xFF38BDF8;
    private static final int COLOR_RED = 0xFFEF4444;
    private static final int COLOR_GRAY = 0xFF64748B;

    private final Activity activity;
    private boolean visible;
    private int chatStyle;

    private final List<ChatEntry> messageList;
    private final ChatAdapter chatAdapter;

    private final RelativeLayout chatLayout;
    private final RecyclerView recyclerView;
    private final TextView btnChatStyle;

    public interface Listener {
        void chatShowKeyboard(boolean z);

        void _chatSend(String str);
    }

    private final Listener listener;

    private static class ChatEntry {
        final SpannableString rawMessage;
        final String header;
        final String body;
        final String time;
        final int accentColor;

        ChatEntry(SpannableString rawMessage, String header, String body, String time, int accentColor) {
            this.rawMessage = rawMessage;
            this.header = header;
            this.body = body;
            this.time = time;
            this.accentColor = accentColor;
        }
    }

    public Chat(Activity activity, Listener listener) {
        this.activity = activity;
        this.listener = listener;
        this.visible = false;

        SharedPreferences prefs = activity.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        this.chatStyle = prefs.getInt(KEY_CHAT_STYLE, STYLE_CARD);

        messageList = new ArrayList<>();
        chatAdapter = new ChatAdapter(messageList, chatStyle);

        chatLayout = (RelativeLayout) activity.getLayoutInflater().inflate(R.layout.activity_game_chat, null);
        activity.addContentView(chatLayout, new RelativeLayout.LayoutParams(-1, -1));

        LinearLayout chat = chatLayout.findViewById(R.id.chat);
        chat.setOnClickListener(v -> listener.chatShowKeyboard(true));

        btnChatStyle = chatLayout.findViewById(R.id.btn_chat_style);
        updateStyleButtonLabel();
        btnChatStyle.setOnClickListener(v -> toggleChatStyle());

        recyclerView = chatLayout.findViewById(R.id.recyclerview_chat);
        recyclerView.setLayoutManager(new LinearLayoutManager(activity));
        recyclerView.setAdapter(chatAdapter);

        show(false);
    }

    public boolean isVisible() {
        return visible;
    }

    public void show(boolean show) {
        visible = show;
        chatLayout.setVisibility(show ? View.VISIBLE : View.GONE);
    }

    public int getChatStyle() {
        return chatStyle;
    }

    public void setChatStyle(int style) {
        chatStyle = (style == STYLE_PLAIN) ? STYLE_PLAIN : STYLE_CARD;
        activity.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
                .edit()
                .putInt(KEY_CHAT_STYLE, chatStyle)
                .apply();
        updateStyleButtonLabel();
        chatAdapter.setStyle(chatStyle);
    }

    public void toggleChatStyle() {
        setChatStyle(chatStyle == STYLE_CARD ? STYLE_PLAIN : STYLE_CARD);
    }

    private void updateStyleButtonLabel() {
        if (btnChatStyle != null) {
            btnChatStyle.setText(chatStyle == STYLE_CARD ? "UI" : "TEKS");
        }
    }

    public void onSend(String keyboardString) {
        if (!keyboardString.isEmpty()) {
            listener._chatSend(keyboardString);
            listener.chatShowKeyboard(false);
        }
    }

    public void addMessage(SpannableString message) {
        addMessage(message, null, 0);
    }

    public void addMessage(SpannableString message, String customHeader, int customAccentColor) {
        String raw = message != null ? message.toString() : "";
        String clean = raw.replaceAll("\\{[0-9A-Fa-f]{6}\\}", "").trim();
        String time = new SimpleDateFormat("h:mm a", Locale.US).format(new Date());

        String header = customHeader;
        String body = clean;
        int accent = customAccentColor != 0 ? customAccentColor : detectAccentColor(clean);

        if (header == null || header.isEmpty()) {
            int colonIdx = clean.indexOf(": ");
            if (colonIdx > 0 && colonIdx <= 32) {
                header = clean.substring(0, colonIdx).trim();
                body = clean.substring(colonIdx + 2).trim();
            } else {
                header = detectDefaultHeader(clean);
            }
        }

        messageList.add(new ChatEntry(message, header, body, time, accent));
        chatAdapter.notifyItemInserted(messageList.size() - 1);
        recyclerView.smoothScrollToPosition(messageList.size() - 1);
    }

    private static int detectAccentColor(String text) {
        String lower = text.toLowerCase(Locale.ROOT);
        if (lower.startsWith("((") || lower.contains("ooc")) return COLOR_BLUE;
        if (lower.startsWith("[ad]") || lower.startsWith("ad |") || lower.contains("[iklan]")) return COLOR_YELLOW;
        if (lower.startsWith("* ") || lower.startsWith("me |") || lower.startsWith("[me]")) return COLOR_ORANGE;
        if (lower.startsWith("do |") || lower.startsWith("[do]")) return COLOR_GREEN;
        if (lower.startsWith("@")) return COLOR_CYAN;
        if (lower.contains("anon")) return COLOR_GRAY;
        if (lower.contains("error") || lower.contains("gagal") || lower.startsWith("[!]") || lower.contains("admin")) return COLOR_RED;
        return COLOR_BLUE;
    }

    private static String detectDefaultHeader(String text) {
        String lower = text.toLowerCase(Locale.ROOT);
        if (lower.startsWith("((") || lower.contains("ooc")) return "OOC";
        if (lower.startsWith("[ad]") || lower.contains("[iklan]")) return "Ad";
        if (lower.startsWith("* ")) return "Action";
        if (lower.startsWith("@")) return "Tweet";
        if (lower.contains("anon")) return "Anonymous";
        return "Server";
    }

    private static class ChatAdapter extends RecyclerView.Adapter<ChatAdapter.MessageViewHolder> {
        private final List<ChatEntry> messageList;
        private int style;

        public ChatAdapter(List<ChatEntry> messageList, int style) {
            this.messageList = messageList;
            this.style = style;
        }

        public void setStyle(int style) {
            this.style = style;
            notifyDataSetChanged();
        }

        @NonNull
        @Override
        public MessageViewHolder onCreateViewHolder(@NonNull ViewGroup parent, int viewType) {
            View view = LayoutInflater.from(parent.getContext()).inflate(R.layout.layout_chat_item, parent, false);
            return new MessageViewHolder(view);
        }

        @Override
        public void onBindViewHolder(@NonNull MessageViewHolder holder, int position) {
            holder.bind(messageList.get(position), style);
        }

        @Override
        public int getItemCount() {
            return messageList.size();
        }

        public static class MessageViewHolder extends RecyclerView.ViewHolder {
            private final View cardContainer;
            private final View accentBar;
            private final TextView headerView;
            private final TextView timeView;
            private final TextView cardMessageView;
            private final TextView plainMessageView;

            public MessageViewHolder(View itemView) {
                super(itemView);
                cardContainer = itemView.findViewById(R.id.chat_card_container);
                accentBar = itemView.findViewById(R.id.chat_accent);
                headerView = itemView.findViewById(R.id.textview_header);
                timeView = itemView.findViewById(R.id.textview_time);
                cardMessageView = itemView.findViewById(R.id.textview_message_card);
                plainMessageView = itemView.findViewById(R.id.textview_message);
            }

            public void bind(ChatEntry entry, int style) {
                if (style == STYLE_PLAIN) {
                    cardContainer.setVisibility(View.GONE);
                    plainMessageView.setVisibility(View.VISIBLE);
                    if (entry.rawMessage != null) {
                        plainMessageView.setText(Utils.getColoredString(entry.rawMessage.toString()));
                    } else {
                        plainMessageView.setText("");
                    }
                    return;
                }

                plainMessageView.setVisibility(View.GONE);
                cardContainer.setVisibility(View.VISIBLE);

                headerView.setText(entry.header);
                timeView.setText(entry.time);
                cardMessageView.setText(entry.body);

                if (accentBar.getBackground() instanceof GradientDrawable) {
                    ((GradientDrawable) accentBar.getBackground().mutate()).setColor(entry.accentColor);
                } else {
                    accentBar.setBackgroundColor(entry.accentColor);
                }
            }
        }
    }
}

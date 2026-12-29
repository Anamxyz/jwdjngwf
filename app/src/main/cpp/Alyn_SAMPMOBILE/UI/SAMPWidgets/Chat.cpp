#include "../UI.h"
#include "../../Game/Game.h"
#include "../../Net/NetGame.h"
#include "../../Java/Java.h"
#include <algorithm>

extern UI* pUI;
extern Game* pGame;
extern NetGame* pNetGame;

bool Chat::m_timestamp = false;

Chat::Chat()
		: ListBox(), m_commands()
{
	m_timestamp = Settings::timestamp();
}

static std::string imColorToHex(const ImColor& c)
{
	int r = (int) (c.Value.x * 255.0f);
	int g = (int) (c.Value.y * 255.0f);
	int b = (int) (c.Value.z * 255.0f);
	char hex[10];
	snprintf(hex, sizeof(hex), "#%02X%02X%02X", r & 0xFF, g & 0xFF, b & 0xFF);
	return std::string(hex);
}

void Chat::addChatMessage(const std::string& message, const std::string& nick, const ImColor& nick_color)
{
	std::string full_message = nick + "{FFFFFF}: " + message;
	addMessage(full_message, UI::fixcolor(nick_color));
	if (g_java) {
		g_java->addChatMessage(message.c_str(), nick.c_str(), imColorToHex(UI::fixcolor(nick_color)).c_str());
	}
}

void Chat::addInfoMessage(const std::string& format, ...)
{
	char tmp_buf[512];

	va_list args;
	va_start(args, format);
	vsprintf(tmp_buf, format.c_str(), args);
	va_end(args);

	addMessage(std::string(tmp_buf), ImColor(0x88, 0xFF, 0x62));
	if (g_java) {
		g_java->addInfoMessage(tmp_buf);
	}
}

void Chat::addDebugMessage(const std::string& format, ...)
{
	char tmp_buf[512];

	va_list args;
	va_start(args, format);
	vsprintf(tmp_buf, format.c_str(), args);
	va_end(args);

	addMessage(std::string(tmp_buf), ImColor(0xA9, 0xC4, 0xE4));
	if (g_java) {
		g_java->addDebugMessage(tmp_buf);
	}
}

void Chat::addClientMessage(const std::string& message, const ImColor& color)
{
	addMessage(message, UI::fixcolor(color));
	if (g_java) {
		g_java->addClientMessage(message.c_str(), imColorToHex(UI::fixcolor(color)).c_str());
	}
}

void Chat::addMessage(const std::string& message, const ImColor& color)
{
	if (this->itemsCount() > UISettings::chatMaxMessages()) {
		this->removeItem(0);
	}

	auto item = new MessageItem(message, color);
	this->addItem(item);
	this->setScrollY(1.0f);
}

void Chat::addClientCommand(const std::string& cmd_name, const std::function<void(const std::string&)>& callback)
{
	m_commands[cmd_name] = callback;
}

void Chat::draw(ImGuiRenderer* renderer)
{
	ListBox::draw(renderer);
}

void Chat::activateEvent(bool active)
{
	/*if (active) {
		this->setScrollable(true);
	}
	else {
		this->setScrollable(false);
	}*/
}

void Chat::touchPopEvent()
{
	if (pUI->scoreboard()->visible()) return;
	pUI->keyboard()->show(this);
}

void Chat::keyboardEvent(const std::string& input)
{
	if (input.empty()) return;

	if (input[0] == '/') {
		std::string cmd_name;
		std::string cmd_param;

		size_t space_pos = input.find(' ');
		if (space_pos != std::string::npos) {
			cmd_name = input.substr(1, space_pos - 1);
			cmd_param = input.substr(space_pos + 1);
		}
		else {
			cmd_name = input.substr(1);
		}

		auto cmd = m_commands.find(cmd_name);
		if (cmd != m_commands.end()) {
			cmd->second(cmd_param);
		}
		else {
			if (pNetGame) {
				pNetGame->SendChatCommand(input.c_str());
			}
		}
	}
	else {
		if (pNetGame) {
			pNetGame->SendChatMessage(input.c_str());
		}
	}
}

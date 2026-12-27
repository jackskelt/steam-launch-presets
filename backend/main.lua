-- The backend exists for the patches below: Millennium only takes them from Lua.
local millennium = require("millennium")

local function on_load()
    millennium.ready()
end

-- Inserts the presets panel right after the "Launch Options" field in the
-- Properties window (Steam games and non-Steam shortcuts).
local panel = [=[(0,\2.jsx)(#{{self}}?.presets?.Panel||(()=>null),{appid:\3})]=]

-- Millennium only applies `transforms` inside the text matched by `find`, so each
-- `find` has to cover the whole snippet being replaced.
local steam_field = [=[(\(0,([\w$]+)\.jsx\)\([\w$]+,\{"aria-labelledby":[\w$]+,"aria-describedby":[\w$]+,spellCheck:!1,value:[\w$]+\.strLaunchOptions,setValue:[\w$]+=>SteamClient\.Apps\.SetAppLaunchOptions\(([\w$]+\.unAppID),[\w$]+\)\}\))]=]
local shortcut_field = [=[(\(0,([\w$]+)\.jsx\)\([\w$]+,\{className:[\w$]+,spellCheck:!1,value:[\w$]+\.strLaunchOptions,setValue:[\w$]+=>SteamClient\.Apps\.SetShortcutLaunchOptions\(([\w$]+),[\w$]+\),title:[\w$]+\(`#AppProperties_LaunchOptionsSection`\)\}\))]=]
local chunks = [=[chunk~[0-9a-f]+\.js]=]

return {
    on_load = on_load,
    patches = {
        {
            find = steam_field,
            file = chunks,
            transforms = { { match = steam_field, replace = [=[\1,]=] .. panel } },
        },
        {
            find = shortcut_field,
            file = chunks,
            transforms = { { match = shortcut_field, replace = [=[\1,]=] .. panel } },
        },
    },
}

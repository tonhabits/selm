#!/usr/bin/env ruby
# Headless SketchUp-compatible runner for the real SELM Ruby extension.
# Usage: ruby run.rb [--port 4571] [--extension /path/to/selm.rb]
$LOAD_PATH.unshift(__dir__)
require 'sketchup.rb'

port = Integer(ENV['SELM_SKETCHUP_PORT'] || 4571)
ext_path = File.expand_path('../../../bridges/sketchup/selm.rb', __dir__)
i = 0
while i < ARGV.length
  case ARGV[i]
  when '--port' then port = Integer(ARGV[i + 1]); i += 2
  when '--extension' then ext_path = File.expand_path(ARGV[i + 1]); i += 2
  else i += 1
  end
end

# The extension hardcodes SELM::DEFAULT_PORT = 4571. Load it, then restart the
# bridge on the requested port if different.
load ext_path
if defined?(SELM::Bridge) && SELM::Bridge.respond_to?(:running?) && SELM::Bridge.running?
  current = SELM::Bridge.port
  if current != port
    SELM::Bridge.stop
    SELM::Bridge.start(port)
  end
end
puts "SELM SketchUp Ruby recovery bridge: http://127.0.0.1:#{port} (SketchUp #{Sketchup.version}, Ruby #{RUBY_VERSION})"
$stdout.flush
sleep

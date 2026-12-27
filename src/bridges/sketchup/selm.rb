require 'sketchup.rb'
require 'json'
require 'socket'
require 'timeout'

module SELM
  VERSION = '0.1.0'
  DEFAULT_PORT = 4571
end

require_relative 'selm/ops'
require_relative 'selm/bridge'

unless file_loaded?(__FILE__)
  menu = UI.menu('Plugins')
  menu.add_item('SELM: Start Bridge') { SELM::Bridge.start }
  menu.add_item('SELM: Stop Bridge') { SELM::Bridge.stop }
  menu.add_item('SELM: Status') { SELM::Bridge.show_status }
  menu.add_separator
  menu.add_item('SELM: Create Demo House') { SELM::Ops.create_demo_house }
  file_loaded(__FILE__)
end

begin
  SELM::Bridge.start unless SELM::Bridge.running?
rescue => e
  SELM::Bridge.log("autostart failed: #{e.class}: #{e.message}")
end

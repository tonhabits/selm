module SELM
  module Bridge
    extend self
    @server = nil
    @timer = nil
    @clients = []
    @port = SELM::DEFAULT_PORT

    def port
      @port
    end

    def log_path
      File.join(ENV['TEMP'] || Dir.tmpdir, 'selm-bridge.log')
    end

    def log(msg)
      begin
        File.open(log_path, 'a') { |f| f.puts("[#{Time.now.strftime('%H:%M:%S')}] #{msg}") }
      rescue => e
      end
    end

    def running?
      !@server.nil? && !@server.closed?
    end

    def start(port = SELM::DEFAULT_PORT)
      return { ok: true, already: true, port: @port } if running?
      @port = port
      @server = TCPServer.new('127.0.0.1', port)
      @clients = []
      @timer = UI.start_timer(0.05, true) { poll }
      log("started on #{port}, timer=#{@timer.inspect}")
      { ok: true, port: port }
    rescue => e
      log("start failed: #{e.class}: #{e.message}")
      @server = nil
      { ok: false, error: "#{e.class}: #{e.message}" }
    end

    def stop
      if @timer
        UI.stop_timer(@timer) rescue nil
        @timer = nil
      end
      @clients.each { |c| c[:sock].close rescue nil }
      @clients = []
      begin
        @server.close if @server && !@server.closed?
      rescue => e
      end
      @server = nil
      { ok: true }
    end

    def poll
      return unless @server
      loop do
        begin
          sock = @server.accept_nonblock
          @clients << { sock: sock, buf: '', at: Time.now }
        rescue IO::WaitReadable, Errno::EAGAIN, Errno::EWOULDBLOCK
          break
        rescue IOError, Errno::EBADF
          break
        rescue => e
          log("accept error: #{e.class}: #{e.message}")
          break
        end
      end

      @clients.each do |c|
        next if c[:closed]
        sock = c[:sock]
        begin
          loop do
            chunk = sock.read_nonblock(4096)
            c[:buf] << chunk
          end
        rescue IO::WaitReadable, Errno::EAGAIN, Errno::EWOULDBLOCK
        rescue EOFError
          c[:closed] = true
        rescue => e
          log("read error: #{e.class}: #{e.message}")
          c[:closed] = true
        end
      end

      @clients.each do |c|
        next if c[:handled] || c[:closed]
        buf = c[:buf]
        sep = buf.include?("\r\n\r\n") ? "\r\n\r\n" : (buf.include?("\n\n") ? "\n\n" : nil)
        next unless sep
        head, body = buf.split(sep, 2)
        lines = head.split(/\r?\n/)
        request_line = lines.shift.to_s
        method, path, _ = request_line.split(' ')
        headers = {}
        lines.each do |line|
          k, v = line.split(':', 2)
          headers[k.downcase.strip] = v.strip if k && v
        end
        length = (headers['content-length'] || '0').to_i
        next if (body || '').bytesize < length
        body = (body || '')[0, length]
        c[:handled] = true
        begin
          status, obj = handle_request(method, path, body)
          write_response(c[:sock], status, obj)
        rescue => e
          log("handle error: #{e.class}: #{e.message}")
          begin
            write_response(c[:sock], 500, { ok: false, error: "#{e.class}: #{e.message}" })
          rescue => e2
          end
        end
        c[:sock].close rescue nil
        c[:closed] = true
      end

      @clients.reject! { |c| c[:closed] || (Time.now - c[:at] > 30) }
    rescue => e
      log("poll error: #{e.class}: #{e.message}")
    end

    def handle_request(method, path, body)
      log("request #{method} #{path}")
      if method == 'GET' && (path == '/status' || path == '/')
        [200, Ops.dispatch('status', {})]
      elsif method == 'POST' && path == '/exec'
        payload = JSON.parse(body) rescue {}
        action = payload['action']
        params = payload['params'] || {}
        [200, Ops.dispatch(action, params)]
      elsif method == 'POST' && path == '/shutdown'
        stop
        [200, { ok: true }]
      else
        [404, { ok: false, error: 'Not found' }]
      end
    end

    def write_response(socket, status, obj)
      body = JSON.generate(obj)
      reason = status == 200 ? 'OK' : (status == 404 ? 'Not Found' : 'Error')
      socket.write("HTTP/1.1 #{status} #{reason}\r\n")
      socket.write("Content-Type: application/json\r\n")
      socket.write("Content-Length: #{body.bytesize}\r\n")
      socket.write("Connection: close\r\n")
      socket.write("\r\n")
      socket.write(body)
    end

    def show_status
      UI.messagebox("SELM bridge: #{running? ? "running on http://127.0.0.1:#{@port}" : 'stopped'}\nSketchUp #{Sketchup.version}")
    end
  end
end

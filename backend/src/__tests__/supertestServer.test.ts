import http from 'http';
import request from 'supertest';

// Every integration suite reaches the app through the throwaway server supertest starts per
// request. Before supertest 7.3.1 that server listened on every address (::) while the request
// went to 127.0.0.1, and on macOS the port it was given could already belong to another
// program's 127.0.0.1 listener, which then answered the test instead: one random failure per
// full backend run.
describe('the server supertest starts for a request', () => {
  it('listens on 127.0.0.1, the address the request goes to', async () => {
    const server = http.createServer((_req, res) => {
      res.end(JSON.stringify(server.address()));
    });

    const response = await request(server).get('/');

    expect(JSON.parse(response.text)).toMatchObject({ address: '127.0.0.1' });
  });
});

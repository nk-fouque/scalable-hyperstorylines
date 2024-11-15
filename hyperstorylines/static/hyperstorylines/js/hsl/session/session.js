import {getLoginUrl} from "../hsl-utils.js";

export default function session() {
    var _hsl

    var _activeSession

    var session = {}

    session.hsl = function (hsl) {
        _hsl = hsl
        createContainers()
        return session
    }

    function createContainers() {
        const div = d3.select('.toolbar')
            .append('div')
            .attr('class', 'session-modal-panel')

        const sessionModal = div.append('div')
            .attr('id', 'sessionModal')
            .attr('class', 'modal fade')
            .append('div').attr('class', 'modal-dialog')
            .append('div').attr('class', 'modal-content')
            .style('max-height', 'calc(100vh - 2 * var(--bs-modal-margin))')
            .style('overflow', 'scroll')

        const header = sessionModal.append('div').attr('class', 'modal-header')
        header.append('h5')
            .attr('class', 'modal-title')
            .html("Session")
        header.append('button')
            .attr('type', 'button')
            .attr('class', 'btn-close')
            .attr('data-bs-dismiss', 'modal')
            .attr('aria-label', 'Close')

        const body = sessionModal.append('div')
            .attr('class', 'modal-body')
        body.append('p')
            .html('Username :')
        body.append('input')
            .attr('id', 'usernameInput')

        sessionModal.append('div')
            .attr('class', 'modal-footer')
            .append('button')
            .attr('type', 'button')
            .attr('class', 'btn btn-secondary')
            .html('Login')
            .on('click', () => {
                const username = d3.select('#usernameInput').property('value')
                session.setSession(username)
                login(username).then(json => {
                })
            })

    }

    //SETTERS
    session.setSession = function (username) {
        _activeSession = username
    }

    //GETTERS
    session.getActive = function () {
        return _activeSession
    }

    return session
}

async function login(username) {
    const url = getLoginUrl(username)
    console.log(url)
    var headers = new Headers();
    headers.append('X-CSRFToken', csrftoken);

    const response = await fetch(url, {
        method: 'POST',
        headers: headers,
        body: JSON.stringify({username: username}),
        credentials: 'include'
    })
    if (!response.ok) {
        const message = `An error has occured: ${response.status}`;
        throw new Error(message);
    }
    const result = await response.json()
    console.log(result)
    return result
}
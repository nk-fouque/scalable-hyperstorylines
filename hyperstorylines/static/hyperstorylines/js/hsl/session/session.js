import {getLoginUrl} from "../url-utils.js";
import userKnowledge from "./user-knowledge.js";
import {alertError, alertInfo} from "../ui/errors.js";

export default function session() {
    var _hsl

    var _activeSession
    var _activeParams

    var _userKnowledge

    var session = {}

    session.hsl = function (hsl) {
        _hsl = hsl
        _userKnowledge = userKnowledge().hsl(hsl)
        createContainers()
        return session
    }

    function createContainers() {
        const div = d3.select('.toolbar')
            .append('div')
            .attr('class', 'session-modal-panel')

        const sessionModal = div.append('div')
            .attr('id', 'sessionModal')
            .attr('class', 'modal modal-lg fade')
            .append('div').attr('class', 'modal-dialog')
            .append('div').attr('class', 'modal-content')
            .style('max-height', 'calc(100vh - 2 * var(--bs-modal-margin))')
            .style('overflow', 'scroll')
        $('#sessionModal').on('shown.bs.modal', () => {
            $('#usernameInput').focus()
        })

        const header = sessionModal.append('div').attr('class', 'modal-header')
        header.append('h5')
            .attr('class', 'modal-title')
            .html("Session")
        header.append('button')
            .attr('type', 'button')
            .attr('class', 'btn-close')
            .attr('aria-label', 'Close')
            .on('click', () => {
                if (_activeSession !== undefined) {
                    session.hideModal()
                }
            })

        function submit() {
            const username = d3.select('#usernameInput').property('value')
            d3.select('#usernameInput').attr('disabled', true)
            session.setSession(username)
            login(username).then(json => {
                if (json.status === 'created') alertInfo("Creating session")
                if (json.status === 'existing') alertInfo("Reloading session")
                console.debug(json)
                session.hideModal()
                _hsl.changeUser(json)
            }).catch(error => {
                console.debug('Login Error')
                alertError(error)
            }).finally(() => {
                d3.select('#usernameInput').attr('disabled', null)
            })
        }

        const body = sessionModal.append('div')
            .attr('class', 'modal-body')
        body.append('p')
            .html('Give a name for your session :')
        body.append('input')
            .attr('id', 'usernameInput')
            .on('keydown', (event) => {
                if (event.keyCode === 13) {
                    submit()
                    event.preventDefault()
                }
            })

        sessionModal.append('div')
            .attr('class', 'modal-footer')
            .append('button')
            .attr('type', 'button')
            .attr('class', 'btn btn-secondary')
            .html('Save')
            .on('click', () => {
                submit()
            })
    }

    session.forceModal = function () {
        d3.select('#sessionModal')
            .attr('data-bs-backdrop', 'static')
            .attr('data-bs-keyboard', false)
    }

    session.showModal = function () {
        const sessionModal = bootstrap.Modal.getOrCreateInstance('#sessionModal')
        sessionModal.show()
    }

    session.hideModal = function () {
        d3.select('#sessionModal')
            .attr('data-bs-backdrop', true)
            .attr('data-bs-keyboard', true)
        const sessionModal = bootstrap.Modal.getOrCreateInstance('#sessionModal')
        sessionModal.hide()
    }

    session.askLogin = function () {
        session.forceModal()
        session.showModal()
    }

    //SETTERS
    session.setSession = function (username) {
        _activeSession = username
    }

    session.setParams = function (params) {
        // console.debug(params)
        _activeParams = params
        _userKnowledge.setManualGroups(params.manual_groups, params.manual_groups_map)
    }

    //GETTERS
    session.getActive = function () {
        return _activeSession
    }

    session.getParams = function () {
        return _activeParams
    }

    session.userKnowledge = function () {
        return _userKnowledge
    }

    return session
}

async function login(username) {
    const url = getLoginUrl(username)
    var headers = new Headers();
    headers.append('X-CSRFToken', csrftoken);

    const response = await fetch(url, {
        method: 'POST',
        headers: headers,
        body: JSON.stringify({username: username}),
        credentials: 'include'
    })
    if (!response.ok) {
        const error = await response.text()
        const message = `An error has occured: ${response.status} - ${error}`;
        throw new Error(message);
    }
    const result = await response.json()
    return result
}
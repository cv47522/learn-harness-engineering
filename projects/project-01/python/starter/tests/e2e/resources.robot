*** Settings ***
Library    Process
Library    RequestsLibrary
Library    OperatingSystem
Library    Collections

*** Variables ***
${BASE_URL}    http://127.0.0.1:8765

*** Keywords ***
Boot Server
    [Documentation]    Start uvicorn in a subprocess with an isolated KB_DATA_DIR.
    ${data_dir}=    Evaluate    tempfile.mkdtemp(prefix='kb-e2e-')    modules=tempfile
    Set Suite Variable    ${KB_DATA_DIR}    ${data_dir}
    ${proc}=    Start Process
    ...    python    -m    uvicorn    kb.app:app    --host    127.0.0.1    --port    8765
    ...    env:KB_DATA_DIR=${data_dir}
    ...    stdout=${data_dir}/uvicorn.out
    ...    stderr=${data_dir}/uvicorn.err
    Set Suite Variable    ${SERVER_PROC}    ${proc}
    Wait For Healthz
    Create Session    kb    ${BASE_URL}

Wait For Healthz
    [Documentation]    Poll /healthz up to 10 seconds.
    Wait Until Keyword Succeeds    10x    1s    Healthz Returns 200

Healthz Returns 200
    ${response}=    GET    ${BASE_URL}/healthz    expected_status=200

Kill Server
    Terminate Process    ${SERVER_PROC}    kill=True

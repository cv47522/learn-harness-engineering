*** Settings ***
Resource         resources.robot
Suite Setup      Boot Server
Suite Teardown   Kill Server

*** Test Cases ***
Ask Returns Answer And At Least One Citation
    ${body}=    Create Dictionary    question=what is harness?
    ${response}=    POST    ${BASE_URL}/ask    json=${body}    expected_status=200
    ${json}=    Set Variable    ${response.json()}
    Should Not Be Empty    ${json}[answer]
    ${citations}=    Set Variable    ${json}[citations]
    ${count}=    Get Length    ${citations}
    Should Be True    ${count} >= 1

Ask Uses Fallback Citation On Empty Store
    ${body}=    Create Dictionary    question=anything
    ${response}=    POST    ${BASE_URL}/ask    json=${body}    expected_status=200
    Should Be Equal
    ...    ${response.json()}[citations][0][source]
    ...    <no documents available>

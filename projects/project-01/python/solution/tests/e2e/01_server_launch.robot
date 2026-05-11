*** Settings ***
Resource         resources.robot
Suite Setup      Boot Server
Suite Teardown   Kill Server

*** Test Cases ***
Healthz Returns OK Status
    ${response}=    GET    ${BASE_URL}/healthz    expected_status=200
    Should Be Equal    ${response.json()}[status]    ok

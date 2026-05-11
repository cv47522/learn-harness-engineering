*** Settings ***
Resource         resources.robot
Suite Setup      Boot Server
Suite Teardown   Kill Server

*** Test Cases ***
Empty Data Dir Returns Empty Array
    ${response}=    GET    ${BASE_URL}/documents    expected_status=200
    Length Should Be    ${response.json()}    0

Document Dropped Into Documents Dir Appears In Listing
    ${path}=    Set Variable    ${KB_DATA_DIR}/documents/intro.json
    Create File    ${path}    {"id": "intro", "title": "Intro", "body": "hello"}
    ${response}=    GET    ${BASE_URL}/documents    expected_status=200
    Length Should Be    ${response.json()}    1
    Should Be Equal    ${response.json()}[0][id]       intro
    Should Be Equal    ${response.json()}[0][title]    Intro

Feature: Consistent API error handling
  In order to know what happened and what I can do next
  As a platform user
  I want clear messages when a request fails

  Scenario: A protected page sends a visitor to the login page and back
    When I visit "/users"
    Then I should be on "/login?returnTo=%2Fusers"
    When I enter "demo" and "password"
    Then I should be on "/users"

  Scenario: An external return address is ignored
    When I visit "/login?returnTo=https%3A%2F%2Fexample.com"
    And I enter "demo" and "password"
    Then I should be on "/"

  Scenario: A forbidden request shows the not authorized page
    Given the backend answers "GET" "/users/1" with status 403
    When I visit "/users/1"
    Then I should see the heading "Not authorized"

  Scenario: An unknown page is reported as not found
    When I visit "/this-page-does-not-exist"
    Then I should see the heading "Page not found"

  Scenario: A rate limited login counts down before allowing another try
    Given the backend rate limits "GET" "/identity" for 3 seconds
    When I visit "/login"
    And I enter "demo" and "password"
    Then I should see the alert "Too many requests, please try again in"
    And the "login" button should be disabled
    And the "login" button should become enabled
    And the backend should have received 1 request

  Scenario: Field errors are shown next to the form fields
    Given the backend rejects "POST" "/users" with the field error "email" "That email is not valid here"
    When I visit "/users/register"
    And I submit a registration
    Then I should see "That email is not valid here" next to the "email" field

  Scenario: A server error is generic and can be retried
    Given the backend answers "GET" "/users/1" with status 500
    When I visit "/users/1"
    Then I should see the alert "Something went wrong. Please try again."
    And I should not see "java.lang"
    When the backend recovers
    And I click the button "Try again"
    Then I should see the user page for "demo"

  Scenario: A network failure is generic
    Given the backend is unreachable for "GET" "/identity"
    When I visit "/login"
    And I enter "demo" and "password"
    Then I should see the alert "Something went wrong. Please try again."
